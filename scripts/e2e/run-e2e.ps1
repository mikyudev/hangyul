param(
    [string]$BaseUrl = "http://localhost:18081",
    [string]$ExcelPath = "",
    [bool]$ApproveDuplicate = $false,
    [int]$SseSeconds = 25,
    [int]$SseReplayProbeSeconds = 8,
    [int]$WaitForSseCompletedSeconds = 150,
    [string]$EnvPath = ""
)

$ErrorActionPreference = "Stop"
$PSNativeCommandUseErrorActionPreference = $false

function Invoke-SseCapture {
    param(
        [string]$Url,
        [string]$Token,
        [int]$Seconds,
        [string]$LogPath
    )

    $previousErrorActionPreference = $ErrorActionPreference
    $ErrorActionPreference = "Continue"
    try {
        $raw = & curl.exe -sS -N --max-time $Seconds -H "Authorization: Bearer $Token" -H "Accept: text/event-stream" $Url 2>$null
        $exitCode = $LASTEXITCODE
    } finally {
        $ErrorActionPreference = $previousErrorActionPreference
    }
    if ($exitCode -ne 0 -and $exitCode -ne 28) {
        throw "SSE capture failed. curl exitCode=$exitCode"
    }

    $text = [string]::Join("`n", @($raw))
    $text | Set-Content -LiteralPath $LogPath -Encoding UTF8

    $eventCount = ([regex]::Matches($text, "(?m)^event:")).Count
    $hasCompleted = $text -match "(?m)^event:REFINE_COMPLETED$"

    return [PSCustomObject]@{
        ExitCode = $exitCode
        EventCount = $eventCount
        HasCompleted = $hasCompleted
    }
}

$repoRoot = Resolve-Path (Join-Path $PSScriptRoot "..\..")
if ([string]::IsNullOrWhiteSpace($ExcelPath)) {
    $ExcelPath = Join-Path $repoRoot "docs\health-test.xls"
}
if ([string]::IsNullOrWhiteSpace($EnvPath)) {
    $EnvPath = Join-Path $repoRoot ".env"
}

if (-not (Test-Path -LiteralPath $ExcelPath)) {
    throw "Excel file not found: $ExcelPath"
}

$token = & (Join-Path $PSScriptRoot "generate-test-jwt.ps1") -EnvPath $EnvPath
if ([string]::IsNullOrWhiteSpace($token)) {
    throw "Failed to generate JWT."
}

$headers = @{
    Authorization = "Bearer $token"
}

Write-Host "[1/8] Uploading file..." -ForegroundColor Cyan
$uploadUrl = "$BaseUrl/api/records/uploads/care-records?approveDuplicate=$($ApproveDuplicate.ToString().ToLower())"
$uploadJson = & curl.exe -sS -f -X POST $uploadUrl -H "Authorization: Bearer $token" -F "file=@$ExcelPath"
$uploadResponse = $uploadJson | ConvertFrom-Json
$uploadId = $uploadResponse.data.uploadId
if (-not $uploadId) {
    throw "uploadId is missing in upload response."
}
Write-Host " uploadId=$uploadId, processed=$($uploadResponse.data.processed), publishedItemCount=$($uploadResponse.data.publishedItemCount)"

Write-Host "[2/8] Checking SSE events..." -ForegroundColor Cyan
$sseUrl = "$BaseUrl/api/records/uploads/care-records/$uploadId/events"
$sseLogPath = Join-Path $PSScriptRoot "last-sse.log"
$sseReplayLogPath = Join-Path $PSScriptRoot "last-sse-replay.log"
$sseResult = Invoke-SseCapture -Url $sseUrl -Token $token -Seconds $SseSeconds -LogPath $sseLogPath
Write-Host " SSE captured ($SseSeconds sec, events=$($sseResult.EventCount)) -> $sseLogPath"

if (-not $sseResult.HasCompleted) {
    Write-Host " SSE completion not observed yet. probing replay until completed (max ${WaitForSseCompletedSeconds}s)..." -ForegroundColor Yellow
    $deadline = (Get-Date).AddSeconds($WaitForSseCompletedSeconds)
    do {
        Start-Sleep -Seconds 5
        $replay = Invoke-SseCapture -Url $sseUrl -Token $token -Seconds $SseReplayProbeSeconds -LogPath $sseReplayLogPath
        if ($replay.HasCompleted) {
            $sseResult = $replay
            break
        }
    } while ((Get-Date) -lt $deadline)
}

if (-not $sseResult.HasCompleted) {
    throw "REFINE_COMPLETED was not observed within $WaitForSseCompletedSeconds seconds."
}
Write-Host " SSE completed event confirmed."

Write-Host "[3/8] Reading upload history APIs..." -ForegroundColor Cyan
$uploadList = Invoke-RestMethod -Method Get -Uri "$BaseUrl/api/records/uploads/care-records" -Headers $headers
$uploadDetail = Invoke-RestMethod -Method Get -Uri "$BaseUrl/api/records/uploads/care-records/$uploadId" -Headers $headers
$listCount = if ($uploadList.data.uploads) { $uploadList.data.uploads.Count } else { 0 }
Write-Host " listCount=$listCount"
Write-Host " detail.status=$($uploadDetail.data.status), targetPeriod=$($uploadDetail.data.targetPeriod)"

Write-Host "[4/8] Reading drafts list..." -ForegroundColor Cyan
$draftList = Invoke-RestMethod -Method Get -Uri "$BaseUrl/api/records/drafts" -Headers $headers
if (-not $draftList.data.drafts -or $draftList.data.drafts.Count -eq 0) {
    throw "No drafts found after upload."
}
$draftId = $draftList.data.drafts[0].draftId
Write-Host " draftId=$draftId"

Write-Host "[5/8] Reading draft detail/preview..." -ForegroundColor Cyan
$draftDetail = Invoke-RestMethod -Method Get -Uri "$BaseUrl/api/records/drafts/$draftId" -Headers $headers
$draftPreview = Invoke-RestMethod -Method Get -Uri "$BaseUrl/api/records/drafts/$draftId/preview" -Headers $headers
Write-Host " approvalStatus(before)=$($draftDetail.data.approvalStatus)"

Write-Host "[6/8] Editing draft text..." -ForegroundColor Cyan
$editPatch = @{
    sections = @{
        healthNursing = @{
            healthManagement = $true
        }
    }
}
$editBody = @{
    refinedText = ($editPatch | ConvertTo-Json -Compress -Depth 8)
} | ConvertTo-Json -Compress
$editBodyPath = Join-Path $PSScriptRoot "last-edit-body.json"
$editBody | Set-Content -LiteralPath $editBodyPath -Encoding UTF8
$editJson = & curl.exe -sS -f -X PATCH "$BaseUrl/api/records/drafts/$draftId/text" -H "Authorization: Bearer $token" -H "Content-Type: application/json; charset=utf-8" --data-binary "@$editBodyPath"
$editResponse = $editJson | ConvertFrom-Json
Write-Host " edit.approvalStatus=$($editResponse.data.approvalStatus)"

Write-Host "[7/8] Approving draft..." -ForegroundColor Cyan
$approveBody = @{
    draftIds = @([long]$draftId)
} | ConvertTo-Json -Compress
$approveResponse = Invoke-RestMethod -Method Patch -Uri "$BaseUrl/api/records/drafts/approve" -Headers $headers -ContentType "application/json" -Body $approveBody
Write-Host " approvedCount=$($approveResponse.data.approvedCount)"

Write-Host "[8/8] Final draft check..." -ForegroundColor Cyan
$draftDetailAfter = Invoke-RestMethod -Method Get -Uri "$BaseUrl/api/records/drafts/$draftId" -Headers $headers
Write-Host " approvalStatus(after)=$($draftDetailAfter.data.approvalStatus)"

Write-Host ""
Write-Host "E2E API flow completed." -ForegroundColor Green
Write-Host "Next: run db-check.sql against local F207 to verify DB-level expectations."
