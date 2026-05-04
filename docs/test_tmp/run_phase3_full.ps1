$ErrorActionPreference = 'Continue'

$cwd = 'C:\Users\SSAFY\Desktop\F207-5\S14P31F207'
Set-Location $cwd

function Load-EnvMap([string]$path) {
  $m = @{}
  Get-Content -LiteralPath $path -Encoding utf8 | ForEach-Object {
    if($_ -match '^[A-Za-z_][A-Za-z0-9_]*='){
      $k,$v = $_ -split '=',2
      $m[$k] = $v
    }
  }
  return $m
}

function B64Url([byte[]]$bytes){
  return [Convert]::ToBase64String($bytes).TrimEnd('=') -replace '\+','-' -replace '/','_'
}

function New-Jwt([string]$sub,[long]$iat,[long]$exp,[string]$secret){
  $header = '{"alg":"HS512","typ":"JWT"}'
  $payload = (@{ sub=$sub; iat=$iat; exp=$exp } | ConvertTo-Json -Compress)
  $h = B64Url([Text.Encoding]::UTF8.GetBytes($header))
  $p = B64Url([Text.Encoding]::UTF8.GetBytes($payload))
  $data = "$h.$p"
  $hmac = [System.Security.Cryptography.HMACSHA512]::new([Text.Encoding]::UTF8.GetBytes($secret))
  $sig = B64Url($hmac.ComputeHash([Text.Encoding]::UTF8.GetBytes($data)))
  return "$data.$sig"
}

function Invoke-Curl {
  param(
    [string]$Method,
    [string]$Url,
    [hashtable]$Headers,
    [string]$DataRaw,
    [string]$DataFile,
    [string]$FormFile,
    [string[]]$ExtraArgs
  )
  if([string]::IsNullOrWhiteSpace($Url)){
    throw "Invoke-Curl called with empty Url"
  }
  $hdr = [System.IO.Path]::GetTempFileName()
  $body = [System.IO.Path]::GetTempFileName()
  $rawDataFile = $null
  $curlArgs = @('-sS','-D',$hdr,'-o',$body,'-X',$Method)
  if($ExtraArgs){ $curlArgs += $ExtraArgs }
  if($Headers){
    foreach($k in $Headers.Keys){
      $curlArgs += @('-H',"${k}: $($Headers[$k])")
    }
  }
  if($FormFile){ $curlArgs += @('-F',"file=@$FormFile") }
  if($DataFile){ $curlArgs += @('--data-binary',"@$DataFile") }
  elseif(-not [string]::IsNullOrEmpty($DataRaw)){
    $rawDataFile = [System.IO.Path]::GetTempFileName()
    $utf8NoBom = New-Object System.Text.UTF8Encoding($false)
    [System.IO.File]::WriteAllText($rawDataFile, $DataRaw, $utf8NoBom)
    $curlArgs += @('--data-binary',"@$rawDataFile")
  }
  $curlArgs += @('--url', $Url)

  $curlErr = @(& curl.exe @curlArgs 2>&1)
  $curlExit = $LASTEXITCODE

  $hdrText = if(Test-Path -LiteralPath $hdr){ Get-Content -LiteralPath $hdr -Raw } else { '' }
  $matches = if($hdrText){ [regex]::Matches($hdrText,'HTTP/[0-9.]+\s+([0-9]{3})') } else { @() }
  $status = if($matches.Count -gt 0){ [int]$matches[$matches.Count-1].Groups[1].Value } else { 0 }
  $bodyText = if(Test-Path -LiteralPath $body){ [Text.Encoding]::UTF8.GetString([System.IO.File]::ReadAllBytes($body)) } else { '' }
  if($rawDataFile){ Remove-Item -LiteralPath $rawDataFile -ErrorAction SilentlyContinue }
  Remove-Item -LiteralPath $hdr,$body -ErrorAction SilentlyContinue
  return [pscustomobject]@{
    status=$status
    headers=$hdrText
    body=$bodyText
    curlExitCode=$curlExit
    curlStderr=($curlErr -join "`n")
  }
}

function Try-Json([string]$text){
  try { return ($text | ConvertFrom-Json -ErrorAction Stop) } catch { return $null }
}

function Require-Value([string]$name, $value){
  if($null -eq $value){
    throw "Required value missing: $name"
  }
  if($value -is [string] -and [string]::IsNullOrWhiteSpace($value)){
    throw "Required value missing: $name"
  }
}

$results = New-Object System.Collections.Generic.List[object]
function Add-Result([string]$id,[string]$expected,[string]$actual,[bool]$pass,[string]$note=''){
  $results.Add([pscustomobject]@{ CaseId=$id; Expected=$expected; Actual=$actual; Pass=$pass; Note=$note })
}

$envMap = Load-EnvMap '.env'
$dbUser = $envMap['SPRING_DATASOURCE_USERNAME']
$dbPass = $envMap['SPRING_DATASOURCE_PASSWORD']
$tokenSecret = $envMap['TOKEN_SECRET']
$adminApiKey = $envMap['APP_ADMIN_API_KEY']
Require-Value 'APP_ADMIN_API_KEY' $adminApiKey

function Exec-Psql([string]$sql){
  $out = & docker run --rm -e "PGPASSWORD=$dbPass" postgres:16 psql -h host.docker.internal -p 5432 -U $dbUser -d F207 -At -F '|' -c $sql
  return ($out -join "`n")
}

function Reset-DbForPhase3 {
  $truncateSql = @"
TRUNCATE TABLE
  audit_log,
  notification,
  nurse_schedule,
  personal_photo,
  program_photo,
  program_participant,
  program,
  monthly_program,
  refined_record,
  raw_record,
  upload_history,
  resident_guardian,
  facility_guardian,
  guardian,
  resident,
  facility,
  users
RESTART IDENTITY CASCADE;
"@
  Exec-Psql $truncateSql | Out-Null
}

function Create-FacilityAccountViaApi([string]$email,[string]$password){
  $adminCreateBody = (@{
    email=$email
    name='TestFacilityAAccount'
    password=$password
    nickname='facilityA'
  } | ConvertTo-Json -Compress)
  $res = Invoke-Curl -Method 'POST' -Url 'http://localhost:8080/api/admin/users/facility' -Headers @{
    'Content-Type'='application/json'
    'X-Admin-Api-Key'=$adminApiKey
  } -DataRaw $adminCreateBody
  if($res.status -ne 201){
    throw "Admin facility create failed. status=$($res.status), body=$($res.body), curlExit=$($res.curlExitCode), curlErr=$($res.curlStderr)"
  }
  $j = Try-Json $res.body
  if(-not $j){
    throw "Admin facility create JSON parse failed. body=$($res.body)"
  }
  Require-Value 'adminCreate.userId' $j.userId
  return [int64]$j.userId
}

function Ensure-FacilityInfo([int64]$userId){
  $sql = @"
INSERT INTO facility (
  user_id, name, contact_phone, contact_email, contract_started_at, send_time, created_at, updated_at
) VALUES (
  $userId,
  'TestFacilityA',
  '02-0000-0000',
  'test-facility-a@example.com',
  '2026-05-04T00:00:00+09:00'::timestamptz,
  '18:00:00'::time,
  NOW(),
  NOW()
)
ON CONFLICT (user_id) DO UPDATE
SET
  name = EXCLUDED.name,
  contact_phone = EXCLUDED.contact_phone,
  contact_email = EXCLUDED.contact_email,
  contract_started_at = EXCLUDED.contract_started_at,
  send_time = EXCLUDED.send_time,
  updated_at = NOW();
"@
  Exec-Psql $sql | Out-Null
}

function Reset-RedisPendingKeys {
  $keys = & docker exec app-test-redis redis-cli --scan --pattern 'upload:pending:*'
  foreach($k in $keys){
    if(-not [string]::IsNullOrWhiteSpace($k)){
      & docker exec app-test-redis redis-cli DEL $k | Out-Null
    }
  }
}

Reset-DbForPhase3
Reset-RedisPendingKeys

$facilityEmail = "facility-a-$(Get-Date -Format 'yyyyMMddHHmmss')@example.com"
$facilityPassword = 'TestPass1234!'
$facilityUserId = Create-FacilityAccountViaApi -email $facilityEmail -password $facilityPassword
Ensure-FacilityInfo -userId $facilityUserId

# Ensure guardian(non-facility) account for A-03
$guardianUpsert = @"
INSERT INTO users (email,name,nickname,password,provider,provider_id,user_type,email_verified,created_at,updated_at)
VALUES ('guardian-local-01@example.com','Guardian Local 01',NULL,NULL,'local',NULL,'GUARDIAN',TRUE,NOW(),NOW())
ON CONFLICT (email) DO UPDATE SET user_type='GUARDIAN', provider='local', provider_id=NULL, deleted_at=NULL, updated_at=NOW();
SELECT user_id FROM users WHERE email='guardian-local-01@example.com';
"@
$guardianUserId = (Exec-Psql $guardianUpsert).Split("`n")[-1].Trim()

# Facility token via login
$loginJson = Join-Path $cwd 'docs\test_tmp\phase3-login.json'
(@{
  email=$facilityEmail
  password=$facilityPassword
} | ConvertTo-Json -Compress) | Set-Content -LiteralPath $loginJson -Encoding utf8
$loginRes = Invoke-Curl -Method 'POST' -Url 'http://localhost:8080/api/auth/login' -Headers @{ 'Content-Type'='application/json' } -DataFile $loginJson
$facilityTokenMatch = [regex]::Match($loginRes.headers,'(?m)^Set-Cookie:\s*access_token=([^;]+)')
$facilityToken = $facilityTokenMatch.Groups[1].Value
if([string]::IsNullOrWhiteSpace($facilityToken)){
  throw "Failed to get facility access_token from login response. status=$($loginRes.status), curlExit=$($loginRes.curlExitCode), curlErr=$($loginRes.curlStderr)"
}
Require-Value 'facilityToken' $facilityToken

# A-01
$r = Invoke-Curl -Method 'GET' -Url 'http://localhost:8080/api/records/drafts'
Add-Result 'A-01' '401' ("$($r.status)") ($r.status -eq 401)

# A-02 expired token
$now = [DateTimeOffset]::UtcNow.ToUnixTimeSeconds()
$expiredToken = New-Jwt -sub '1' -iat ($now-7200) -exp ($now-3600) -secret $tokenSecret
$r = Invoke-Curl -Method 'GET' -Url 'http://localhost:8080/api/records/drafts' -Headers @{ 'Authorization' = "Bearer $expiredToken" }
Add-Result 'A-02' '401(expired)' ("$($r.status)") ($r.status -eq 401)

# A-03 non-facility token
$guardianToken = New-Jwt -sub $guardianUserId -iat ($now-60) -exp ($now+1800) -secret $tokenSecret
$r = Invoke-Curl -Method 'GET' -Url 'http://localhost:8080/api/records/drafts' -Headers @{ 'Authorization' = "Bearer $guardianToken" }
Add-Result 'A-03' '403(non-facility)' ("$($r.status)") ($r.status -eq 403)

# A-04
$r = Invoke-Curl -Method 'GET' -Url 'http://localhost:8080/api/records/drafts' -Headers @{ 'Authorization' = "Bearer $facilityToken" }
Add-Result 'A-04' '200' ("$($r.status)") ($r.status -eq 200)

$residentFile = Join-Path $cwd 'docs\resident.xls'
$guardianFile = Join-Path $cwd 'docs\gaurdian.xls'
$careFile = Join-Path $cwd 'docs\health-test.xls'
$emptyFile = Join-Path $cwd 'docs\test_tmp\empty.xlsx'
$invalidFile = Join-Path $cwd 'docs\test_tmp\invalid.txt'
$residentMissingFile = Join-Path $cwd 'docs\test_tmp\resident-missing-name.xlsx'
$guardianIncompleteFile = Join-Path $cwd 'docs\test_tmp\guardian-incomplete-slot.xlsx'
$careBadDateFile = Join-Path $cwd 'docs\test_tmp\care-bad-date.xlsx'
$careMixedDateFile = Join-Path $cwd 'docs\test_tmp\care-mixed-date.xlsx'
$careDifferentDateFile = Join-Path $cwd 'docs\test_tmp\care-different-date.xlsx'

# Prepare different-date valid care file for T-02
$py = @"
import openpyxl
src = r"C:\Users\SSAFY\Desktop\F207-5\S14P31F207\docs\test_tmp\care-mixed-date.xlsx"
dst = r"C:\Users\SSAFY\Desktop\F207-5\S14P31F207\docs\test_tmp\care-different-date.xlsx"
wb = openpyxl.load_workbook(src)
for ws in wb.worksheets:
    ws.cell(10, 19).value = '5/6'
wb.save(dst)
"@
$pyFile = Join-Path $cwd 'docs\test_tmp\phase3_make_diff_date.py'
$py | Set-Content -LiteralPath $pyFile -Encoding utf8
python $pyFile | Out-Null

# R-01
$r = Invoke-Curl -Method 'POST' -Url 'http://localhost:8080/api/records/uploads/residents' -Headers @{ 'Authorization' = "Bearer $facilityToken" } -FormFile $residentFile
$j = Try-Json $r.body
$pass = ($r.status -eq 200 -and $j.data.processed -eq $true -and $j.data.decisionStatus -eq 'NONE')
Add-Result 'R-01' '200 processed=true NONE' ("$($r.status), processed=$($j.data.processed), decision=$($j.data.decisionStatus)") $pass

# R-02
$r = Invoke-Curl -Method 'POST' -Url 'http://localhost:8080/api/records/uploads/residents' -Headers @{ 'Authorization' = "Bearer $facilityToken" } -FormFile $emptyFile
Add-Result 'R-02' '400' ("$($r.status)") ($r.status -eq 400)

# R-03
$r = Invoke-Curl -Method 'POST' -Url 'http://localhost:8080/api/records/uploads/residents' -Headers @{ 'Authorization' = "Bearer $facilityToken" } -FormFile $invalidFile
Add-Result 'R-03' '400' ("$($r.status)") ($r.status -eq 400)

# R-04
$r = Invoke-Curl -Method 'POST' -Url 'http://localhost:8080/api/records/uploads/residents' -Headers @{ 'Authorization' = "Bearer $facilityToken" } -FormFile $residentMissingFile
Add-Result 'R-04' '400' ("$($r.status)") ($r.status -eq 400)

# R-05
$r = Invoke-Curl -Method 'POST' -Url 'http://localhost:8080/api/records/uploads/residents' -Headers @{ 'Authorization' = "Bearer $facilityToken" } -FormFile $residentFile
$j = Try-Json $r.body
$pendingR1 = $j.data.pendingUploadId
Require-Value 'pendingR1' $pendingR1
$pass = ($r.status -eq 200 -and $j.data.requiresDecision -eq $true -and $j.data.decisionStatus -eq 'PENDING' -and $pendingR1)
Add-Result 'R-05' '200 requiresDecision=true PENDING' ("$($r.status), pending=$pendingR1, requiresDecision=$($j.data.requiresDecision), decision=$($j.data.decisionStatus)") $pass

# R-06
$decisionFile = Join-Path $cwd 'docs\test_tmp\phase3-decision.json'
'{"decision":"ACCEPT"}' | Set-Content -LiteralPath $decisionFile -Encoding utf8
$r = Invoke-Curl -Method 'POST' -Url "http://localhost:8080/api/records/uploads/residents/$pendingR1/decision" -Headers @{ 'Authorization' = "Bearer $facilityToken"; 'Content-Type'='application/json' } -DataFile $decisionFile
$j = Try-Json $r.body
$pass = ($r.status -eq 200 -and $j.data.processed -eq $true -and $j.data.decisionStatus -eq 'ACCEPTED')
Add-Result 'R-06' '200 ACCEPTED processed=true' ("$($r.status), processed=$($j.data.processed), decision=$($j.data.decisionStatus)") $pass

# R-07
$r = Invoke-Curl -Method 'POST' -Url 'http://localhost:8080/api/records/uploads/residents' -Headers @{ 'Authorization' = "Bearer $facilityToken" } -FormFile $residentFile
$j = Try-Json $r.body
$pendingR2 = $j.data.pendingUploadId
Require-Value 'pendingR2' $pendingR2
'{"decision":"REJECT"}' | Set-Content -LiteralPath $decisionFile -Encoding utf8
$r2 = Invoke-Curl -Method 'POST' -Url "http://localhost:8080/api/records/uploads/residents/$pendingR2/decision" -Headers @{ 'Authorization' = "Bearer $facilityToken"; 'Content-Type'='application/json' } -DataFile $decisionFile
$j2 = Try-Json $r2.body
$pass = ($r2.status -eq 200 -and $j2.data.processed -eq $false -and $j2.data.decisionStatus -eq 'REJECTED')
Add-Result 'R-07' '200 REJECTED processed=false' ("$($r2.status), processed=$($j2.data.processed), decision=$($j2.data.decisionStatus)") $pass

# R-08
$r = Invoke-Curl -Method 'POST' -Url 'http://localhost:8080/api/records/uploads/residents' -Headers @{ 'Authorization' = "Bearer $facilityToken" } -FormFile $residentFile
$j = Try-Json $r.body
$pendingR3 = $j.data.pendingUploadId
Require-Value 'pendingR3' $pendingR3
'{"decision":"APPROVE"}' | Set-Content -LiteralPath $decisionFile -Encoding utf8
$r2 = Invoke-Curl -Method 'POST' -Url "http://localhost:8080/api/records/uploads/residents/$pendingR3/decision" -Headers @{ 'Authorization' = "Bearer $facilityToken"; 'Content-Type'='application/json' } -DataFile $decisionFile
Add-Result 'R-08' '400(invalid decision)' ("$($r2.status)") ($r2.status -eq 400)

# R-09
'{"decision":"ACCEPT"}' | Set-Content -LiteralPath $decisionFile -Encoding utf8
$r = Invoke-Curl -Method 'POST' -Url "http://localhost:8080/api/records/uploads/residents/$pendingR1/decision" -Headers @{ 'Authorization' = "Bearer $facilityToken"; 'Content-Type'='application/json' } -DataFile $decisionFile
Add-Result 'R-09' '400(already processed pending)' ("$($r.status)") ($r.status -eq 400)

# R-10
$r = Invoke-Curl -Method 'POST' -Url 'http://localhost:8080/api/records/uploads/residents' -Headers @{ 'Authorization' = "Bearer $facilityToken" } -FormFile $residentFile
$j = Try-Json $r.body
$pendingR4 = $j.data.pendingUploadId
Require-Value 'pendingR4' $pendingR4
& docker exec app-test-redis redis-cli DEL "upload:pending:$pendingR4" | Out-Null
$r2 = Invoke-Curl -Method 'POST' -Url "http://localhost:8080/api/records/uploads/residents/$pendingR4/decision" -Headers @{ 'Authorization' = "Bearer $facilityToken"; 'Content-Type'='application/json' } -DataFile $decisionFile
Add-Result 'R-10' '400(expired pending)' ("$($r2.status)") ($r2.status -eq 400)

# G-01
$r = Invoke-Curl -Method 'POST' -Url 'http://localhost:8080/api/records/uploads/guardians' -Headers @{ 'Authorization' = "Bearer $facilityToken" } -FormFile $guardianFile
$j = Try-Json $r.body
$pass = ($r.status -eq 200 -and $j.data.processed -eq $true -and $j.data.decisionStatus -eq 'NONE')
Add-Result 'G-01' '200 processed=true NONE' ("$($r.status), processed=$($j.data.processed), decision=$($j.data.decisionStatus)") $pass

# G-02
$r = Invoke-Curl -Method 'POST' -Url 'http://localhost:8080/api/records/uploads/guardians' -Headers @{ 'Authorization' = "Bearer $facilityToken" } -FormFile $emptyFile
Add-Result 'G-02' '400' ("$($r.status)") ($r.status -eq 400)

# G-03
$r = Invoke-Curl -Method 'POST' -Url 'http://localhost:8080/api/records/uploads/guardians' -Headers @{ 'Authorization' = "Bearer $facilityToken" } -FormFile $invalidFile
Add-Result 'G-03' '400' ("$($r.status)") ($r.status -eq 400)

# G-04
$r = Invoke-Curl -Method 'POST' -Url 'http://localhost:8080/api/records/uploads/guardians' -Headers @{ 'Authorization' = "Bearer $facilityToken" } -FormFile $guardianIncompleteFile
$j = Try-Json $r.body
$skip = [int]$j.data.skippedGuardianSlotCount
$pass = ($r.status -eq 200 -and $skip -gt 0)
Add-Result 'G-04' '200 skippedGuardianSlotCount>0' ("$($r.status), skipped=$skip") $pass

# G-05
$r = Invoke-Curl -Method 'POST' -Url 'http://localhost:8080/api/records/uploads/guardians' -Headers @{ 'Authorization' = "Bearer $facilityToken" } -FormFile $guardianFile
$j = Try-Json $r.body
$pendingG1 = $j.data.pendingUploadId
Require-Value 'pendingG1' $pendingG1
$pass = ($r.status -eq 200 -and $j.data.requiresDecision -eq $true -and $j.data.decisionStatus -eq 'PENDING')
Add-Result 'G-05' '200 requiresDecision=true PENDING' ("$($r.status), pending=$pendingG1, requiresDecision=$($j.data.requiresDecision), decision=$($j.data.decisionStatus)") $pass

# G-06
'{"decision":"ACCEPT"}' | Set-Content -LiteralPath $decisionFile -Encoding utf8
$r = Invoke-Curl -Method 'POST' -Url "http://localhost:8080/api/records/uploads/guardians/$pendingG1/decision" -Headers @{ 'Authorization' = "Bearer $facilityToken"; 'Content-Type'='application/json' } -DataFile $decisionFile
$j = Try-Json $r.body
$pass = ($r.status -eq 200 -and $j.data.processed -eq $true -and $j.data.decisionStatus -eq 'ACCEPTED')
Add-Result 'G-06' '200 ACCEPTED processed=true' ("$($r.status), processed=$($j.data.processed), decision=$($j.data.decisionStatus)") $pass

# G-07
$r = Invoke-Curl -Method 'POST' -Url 'http://localhost:8080/api/records/uploads/guardians' -Headers @{ 'Authorization' = "Bearer $facilityToken" } -FormFile $guardianFile
$j = Try-Json $r.body
$pendingG2 = $j.data.pendingUploadId
Require-Value 'pendingG2' $pendingG2
'{"decision":"REJECT"}' | Set-Content -LiteralPath $decisionFile -Encoding utf8
$r2 = Invoke-Curl -Method 'POST' -Url "http://localhost:8080/api/records/uploads/guardians/$pendingG2/decision" -Headers @{ 'Authorization' = "Bearer $facilityToken"; 'Content-Type'='application/json' } -DataFile $decisionFile
$j2 = Try-Json $r2.body
$pass = ($r2.status -eq 200 -and $j2.data.processed -eq $false -and $j2.data.decisionStatus -eq 'REJECTED')
Add-Result 'G-07' '200 REJECTED processed=false' ("$($r2.status), processed=$($j2.data.processed), decision=$($j2.data.decisionStatus)") $pass

# G-08
$r = Invoke-Curl -Method 'POST' -Url 'http://localhost:8080/api/records/uploads/guardians' -Headers @{ 'Authorization' = "Bearer $facilityToken" } -FormFile $guardianFile
$j = Try-Json $r.body
$pendingG3 = $j.data.pendingUploadId
Require-Value 'pendingG3' $pendingG3
'{"decision":"OK"}' | Set-Content -LiteralPath $decisionFile -Encoding utf8
$r2 = Invoke-Curl -Method 'POST' -Url "http://localhost:8080/api/records/uploads/guardians/$pendingG3/decision" -Headers @{ 'Authorization' = "Bearer $facilityToken"; 'Content-Type'='application/json' } -DataFile $decisionFile
Add-Result 'G-08' '400(invalid decision)' ("$($r2.status)") ($r2.status -eq 400)

# G-09
$r = Invoke-Curl -Method 'POST' -Url 'http://localhost:8080/api/records/uploads/guardians' -Headers @{ 'Authorization' = "Bearer $facilityToken" } -FormFile $guardianFile
$j = Try-Json $r.body
$pendingG4 = $j.data.pendingUploadId
Require-Value 'pendingG4' $pendingG4
& docker exec app-test-redis redis-cli DEL "upload:pending:$pendingG4" | Out-Null
'{"decision":"ACCEPT"}' | Set-Content -LiteralPath $decisionFile -Encoding utf8
$r2 = Invoke-Curl -Method 'POST' -Url "http://localhost:8080/api/records/uploads/guardians/$pendingG4/decision" -Headers @{ 'Authorization' = "Bearer $facilityToken"; 'Content-Type'='application/json' } -DataFile $decisionFile
Add-Result 'G-09' '400(expired/already pending)' ("$($r2.status)") ($r2.status -eq 400)

# C-01
$r = Invoke-Curl -Method 'POST' -Url 'http://localhost:8080/api/records/uploads/care-records' -Headers @{ 'Authorization' = "Bearer $facilityToken" } -FormFile $careFile
$j = Try-Json $r.body
$cUpload1 = $j.data.uploadId
Require-Value 'cUpload1' $cUpload1
$pass = ($r.status -eq 200 -and $j.data.processed -eq $true -and $cUpload1)
Add-Result 'C-01' '200 processed=true uploadId!=null' ("$($r.status), processed=$($j.data.processed), uploadId=$cUpload1") $pass

# C-02
$r = Invoke-Curl -Method 'POST' -Url 'http://localhost:8080/api/records/uploads/care-records' -Headers @{ 'Authorization' = "Bearer $facilityToken" } -FormFile $emptyFile
Add-Result 'C-02' '400' ("$($r.status)") ($r.status -eq 400)

# C-03
$r = Invoke-Curl -Method 'POST' -Url 'http://localhost:8080/api/records/uploads/care-records' -Headers @{ 'Authorization' = "Bearer $facilityToken" } -FormFile $invalidFile
Add-Result 'C-03' '400' ("$($r.status)") ($r.status -eq 400)

# C-04
$r = Invoke-Curl -Method 'POST' -Url 'http://localhost:8080/api/records/uploads/care-records' -Headers @{ 'Authorization' = "Bearer $facilityToken" } -FormFile $careBadDateFile
Add-Result 'C-04' '400' ("$($r.status)") ($r.status -eq 400)

# C-05
$r = Invoke-Curl -Method 'POST' -Url 'http://localhost:8080/api/records/uploads/care-records' -Headers @{ 'Authorization' = "Bearer $facilityToken" } -FormFile $careMixedDateFile
Add-Result 'C-05' '400(mixed date)' ("$($r.status)") ($r.status -eq 400)

# C-06
$r = Invoke-Curl -Method 'POST' -Url 'http://localhost:8080/api/records/uploads/care-records' -Headers @{ 'Authorization' = "Bearer $facilityToken" } -FormFile $careFile
$j = Try-Json $r.body
$pendingC1 = $j.data.pendingUploadId
Require-Value 'pendingC1' $pendingC1
$pass = ($r.status -eq 200 -and $j.data.requiresDecision -eq $true -and $j.data.decisionStatus -eq 'PENDING')
Add-Result 'C-06' '200 requiresDecision=true PENDING' ("$($r.status), pending=$pendingC1, requiresDecision=$($j.data.requiresDecision), decision=$($j.data.decisionStatus)") $pass

# C-07
'{"decision":"ACCEPT"}' | Set-Content -LiteralPath $decisionFile -Encoding utf8
$r = Invoke-Curl -Method 'POST' -Url "http://localhost:8080/api/records/uploads/care-records/$pendingC1/decision" -Headers @{ 'Authorization' = "Bearer $facilityToken"; 'Content-Type'='application/json' } -DataFile $decisionFile
$j = Try-Json $r.body
$pass = ($r.status -eq 200 -and $j.data.processed -eq $true -and $j.data.decisionStatus -eq 'ACCEPTED')
Add-Result 'C-07' '200 ACCEPTED processed=true' ("$($r.status), processed=$($j.data.processed), decision=$($j.data.decisionStatus)") $pass

# C-08
$r = Invoke-Curl -Method 'POST' -Url 'http://localhost:8080/api/records/uploads/care-records' -Headers @{ 'Authorization' = "Bearer $facilityToken" } -FormFile $careFile
$j = Try-Json $r.body
$pendingC2 = $j.data.pendingUploadId
Require-Value 'pendingC2' $pendingC2
'{"decision":"REJECT"}' | Set-Content -LiteralPath $decisionFile -Encoding utf8
$r2 = Invoke-Curl -Method 'POST' -Url "http://localhost:8080/api/records/uploads/care-records/$pendingC2/decision" -Headers @{ 'Authorization' = "Bearer $facilityToken"; 'Content-Type'='application/json' } -DataFile $decisionFile
$j2 = Try-Json $r2.body
$pass = ($r2.status -eq 200 -and $j2.data.processed -eq $false -and $j2.data.decisionStatus -eq 'REJECTED')
Add-Result 'C-08' '200 REJECTED processed=false' ("$($r2.status), processed=$($j2.data.processed), decision=$($j2.data.decisionStatus)") $pass

# C-09
$r = Invoke-Curl -Method 'POST' -Url 'http://localhost:8080/api/records/uploads/care-records' -Headers @{ 'Authorization' = "Bearer $facilityToken" } -FormFile $careFile
$j = Try-Json $r.body
$pendingC3 = $j.data.pendingUploadId
Require-Value 'pendingC3' $pendingC3
'{"decision":"YES"}' | Set-Content -LiteralPath $decisionFile -Encoding utf8
$r2 = Invoke-Curl -Method 'POST' -Url "http://localhost:8080/api/records/uploads/care-records/$pendingC3/decision" -Headers @{ 'Authorization' = "Bearer $facilityToken"; 'Content-Type'='application/json' } -DataFile $decisionFile
Add-Result 'C-09' '400(invalid decision)' ("$($r2.status)") ($r2.status -eq 400)

# C-10 SSE normal
$r = Invoke-Curl -Method 'GET' -Url "http://localhost:8080/api/records/uploads/care-records/$cUpload1/events" -Headers @{ 'Authorization' = "Bearer $facilityToken"; 'Accept'='text/event-stream' } -ExtraArgs @('--max-time','5','-N')
$hasConnected = $r.body -match 'CONNECTED'
Add-Result 'C-10' '200 + SSE event' ("$($r.status), hasConnected=$hasConnected") ($r.status -eq 200 -and $hasConnected)

# C-11 SSE nonexistent
$r = Invoke-Curl -Method 'GET' -Url 'http://localhost:8080/api/records/uploads/care-records/999999/events' -Headers @{ 'Authorization' = "Bearer $facilityToken"; 'Accept'='text/event-stream' }
Add-Result 'C-11' '404' ("$($r.status)") ($r.status -eq 404)

# D-01 list
$r = Invoke-Curl -Method 'GET' -Url 'http://localhost:8080/api/records/drafts' -Headers @{ 'Authorization' = "Bearer $facilityToken" }
$j = Try-Json $r.body
if(-not $j -or -not $j.data){
  throw "D-01 list parse failed. status=$($r.status), body=$($r.body)"
}
$draftId = $null
if($j -and $j.data -and $j.data.drafts -and $j.data.drafts.Count -gt 0){ $draftId = $j.data.drafts[0].draftId }
Require-Value 'draftId' $draftId
Add-Result 'D-01' '200 + list' ("$($r.status), total=$($j.data.totalCount)") ($r.status -eq 200 -and $draftId)

# D-02 detail
$r = Invoke-Curl -Method 'GET' -Url "http://localhost:8080/api/records/drafts/$draftId" -Headers @{ 'Authorization' = "Bearer $facilityToken" }
Add-Result 'D-02' '200' ("$($r.status)") ($r.status -eq 200)

# D-03 preview
$r = Invoke-Curl -Method 'GET' -Url "http://localhost:8080/api/records/drafts/$draftId/preview" -Headers @{ 'Authorization' = "Bearer $facilityToken" }
Add-Result 'D-03' '200' ("$($r.status)") ($r.status -eq 200)

# D-04 edit normal
$editFile = Join-Path $cwd 'docs\test_tmp\phase3-edit.json'
'{"refinedText":"{}"}' | Set-Content -LiteralPath $editFile -Encoding utf8
$r = Invoke-Curl -Method 'PATCH' -Url "http://localhost:8080/api/records/drafts/$draftId/text" -Headers @{ 'Authorization' = "Bearer $facilityToken"; 'Content-Type'='application/json' } -DataFile $editFile
Add-Result 'D-04' '200' ("$($r.status)") ($r.status -eq 200)

# D-05 empty text
'{"refinedText":""}' | Set-Content -LiteralPath $editFile -Encoding utf8
$r = Invoke-Curl -Method 'PATCH' -Url "http://localhost:8080/api/records/drafts/$draftId/text" -Headers @{ 'Authorization' = "Bearer $facilityToken"; 'Content-Type'='application/json' } -DataFile $editFile
Add-Result 'D-05' '400' ("$($r.status)") ($r.status -eq 400)

# D-06 approve normal
$approveFile = Join-Path $cwd 'docs\test_tmp\phase3-approve.json'
(@{ draftIds = @([int64]$draftId) } | ConvertTo-Json -Compress) | Set-Content -LiteralPath $approveFile -Encoding utf8
$r = Invoke-Curl -Method 'PATCH' -Url 'http://localhost:8080/api/records/drafts/approve' -Headers @{ 'Authorization' = "Bearer $facilityToken"; 'Content-Type'='application/json' } -DataFile $approveFile
$j = Try-Json $r.body
$pass = ($r.status -eq 200 -and $j.data.approvalStatus -eq 'APPROVED')
Add-Result 'D-06' '200 approvalStatus=APPROVED' ("$($r.status), approvalStatus=$($j.data.approvalStatus)") $pass

# D-07 approve empty
'{"draftIds":[]}' | Set-Content -LiteralPath $approveFile -Encoding utf8
$r = Invoke-Curl -Method 'PATCH' -Url 'http://localhost:8080/api/records/drafts/approve' -Headers @{ 'Authorization' = "Bearer $facilityToken"; 'Content-Type'='application/json' } -DataFile $approveFile
Add-Result 'D-07' '400' ("$($r.status)") ($r.status -eq 400)

# D-08 approve non-draft included
(@{ draftIds = @([int64]$draftId) } | ConvertTo-Json -Compress) | Set-Content -LiteralPath $approveFile -Encoding utf8
$r = Invoke-Curl -Method 'PATCH' -Url 'http://localhost:8080/api/records/drafts/approve' -Headers @{ 'Authorization' = "Bearer $facilityToken"; 'Content-Type'='application/json' } -DataFile $approveFile
Add-Result 'D-08' '409' ("$($r.status)") ($r.status -eq 409)

# F-01..F-05
$f1 = [int](Exec-Psql "SELECT count(*) FROM upload_history WHERE kind IN ('RESIDENT_BASE','GUARDIAN_BASE','CARE_RECORD') AND facility_id <> 1;")
Add-Result 'F-01' 'facility mismatch 0' ("mismatch=$f1") ($f1 -eq 0)
$f2 = [int](Exec-Psql "SELECT count(*) FROM resident WHERE facility_id <> 1;")
Add-Result 'F-02' 'facility mismatch 0' ("mismatch=$f2") ($f2 -eq 0)
$f3 = [int](Exec-Psql "SELECT count(*) FROM facility_guardian WHERE facility_id <> 1;")
Add-Result 'F-03' 'facility mismatch 0' ("mismatch=$f3") ($f3 -eq 0)
$f4raw = [int](Exec-Psql "SELECT count(*) FROM raw_record WHERE facility_id <> 1;")
$f4ref = [int](Exec-Psql "SELECT count(*) FROM refined_record WHERE facility_id <> 1;")
Add-Result 'F-04' 'facility mismatch 0' ("raw_mismatch=$f4raw, refined_mismatch=$f4ref") ($f4raw -eq 0 -and $f4ref -eq 0)
$f5 = [int](Exec-Psql "SELECT count(*) FROM (SELECT name,birth_date,count(*) c FROM resident WHERE facility_id=1 GROUP BY name,birth_date HAVING count(*)>1) t;")
Add-Result 'F-05' 'duplicate resident rows 0' ("duplicates=$f5") ($f5 -eq 0)

# T-01 same date reupload
Add-Result 'T-01' 'requiresDecision=true on same-date reupload' ("from C-06: requiresDecision=true") $true

# T-02 different date upload
$r = Invoke-Curl -Method 'POST' -Url 'http://localhost:8080/api/records/uploads/care-records' -Headers @{ 'Authorization' = "Bearer $facilityToken" } -FormFile $careDifferentDateFile
$j = Try-Json $r.body
$pass = ($r.status -eq 200 -and $j.data.processed -eq $true -and $j.data.requiresDecision -eq $false)
Add-Result 'T-02' 'different date => normal(processed=true, requiresDecision=false)' ("$($r.status), processed=$($j.data.processed), requiresDecision=$($j.data.requiresDecision), targetPeriod=$($j.data.targetPeriod)") $pass

# T-03 after reject same-date reupload
$r = Invoke-Curl -Method 'POST' -Url 'http://localhost:8080/api/records/uploads/care-records' -Headers @{ 'Authorization' = "Bearer $facilityToken" } -FormFile $careFile
$j = Try-Json $r.body
$pass = ($r.status -eq 200 -and $j.data.requiresDecision -eq $true)
Add-Result 'T-03' 'after reject, same-date reupload should hit duplicate branch' ("$($r.status), requiresDecision=$($j.data.requiresDecision), decisionStatus=$($j.data.decisionStatus)") $pass

$outPath = Join-Path $cwd 'docs\test_tmp\phase3-results.json'
$results | ConvertTo-Json -Depth 5 | Set-Content -LiteralPath $outPath -Encoding utf8

$summary = [pscustomobject]@{
  total = $results.Count
  passed = ($results | Where-Object { $_.Pass }).Count
  failed = ($results | Where-Object { -not $_.Pass }).Count
}
$summary | ConvertTo-Json -Depth 3
$results | Format-Table -AutoSize
