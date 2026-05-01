param(
    [string]$BaseUrl = "http://localhost:18081",
    [string]$ExcelPath = "",
    [bool]$ApproveDuplicate = $false,
    [int]$SseSeconds = 20,
    [string]$EnvPath = ""
)

$ErrorActionPreference = "Stop"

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
$sseRaw = & curl.exe -sS -N --max-time $SseSeconds -H "Authorization: Bearer $token" -H "Accept: text/event-stream" $sseUrl
$sseLogPath = Join-Path $PSScriptRoot "last-sse.log"
$sseRaw | Set-Content -LiteralPath $sseLogPath -Encoding UTF8
Write-Host " SSE captured ($SseSeconds sec) -> $sseLogPath"

Write-Host "[3/8] Reading upload history APIs..." -ForegroundColor Cyan
$uploadList = Invoke-RestMethod -Method Get -Uri "$BaseUrl/api/records/uploads/care-records" -Headers $headers
$uploadDetail = Invoke-RestMethod -Method Get -Uri "$BaseUrl/api/records/uploads/care-records/$uploadId" -Headers $headers
Write-Host " listCount=$($uploadList.data.items.Count)"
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
$editBody = @{
    refinedText = $draftDetail.data.refinedText
} | ConvertTo-Json -Compress
$editResponse = Invoke-RestMethod -Method Patch -Uri "$BaseUrl/api/records/drafts/$draftId/text" -Headers $headers -ContentType "application/json" -Body $editBody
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
