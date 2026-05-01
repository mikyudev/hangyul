param(
    [long]$UserId = 900001,
    [int]$ExpiresInSeconds = 3600,
    [string]$EnvPath = ""
)

$ErrorActionPreference = 'Stop'

function ConvertTo-Base64Url {
    param([byte[]]$Bytes)

    return ([Convert]::ToBase64String($Bytes).TrimEnd('=') -replace '\+', '-' -replace '/', '_')
}

function Get-EnvValue {
    param(
        [string]$Path,
        [string]$Key
    )

    if (-not (Test-Path -LiteralPath $Path)) {
        throw "Env file not found: $Path"
    }

    foreach ($line in Get-Content -LiteralPath $Path) {
        $trimmed = $line.Trim()
        if ($trimmed.Length -eq 0 -or $trimmed.StartsWith('#')) {
            continue
        }

        $pair = $trimmed.Split('=', 2)
        if ($pair.Count -ne 2) {
            continue
        }

        if ($pair[0].Trim() -eq $Key) {
            return $pair[1].Trim()
        }
    }

    return $null
}

$repoRoot = Resolve-Path (Join-Path $PSScriptRoot '..\..')
if ([string]::IsNullOrWhiteSpace($EnvPath)) {
    $EnvPath = Join-Path $repoRoot '.env'
}

$tokenSecret = Get-EnvValue -Path $EnvPath -Key 'TOKEN_SECRET'
if ([string]::IsNullOrWhiteSpace($tokenSecret)) {
    throw "TOKEN_SECRET is missing in $EnvPath"
}

$now = [DateTimeOffset]::UtcNow.ToUnixTimeSeconds()
$exp = $now + $ExpiresInSeconds

$header = @{ alg = 'HS512'; typ = 'JWT' }
$payload = @{ sub = "$UserId"; iat = $now; exp = $exp }

$headerJson = [System.Text.Encoding]::UTF8.GetBytes(($header | ConvertTo-Json -Compress))
$payloadJson = [System.Text.Encoding]::UTF8.GetBytes(($payload | ConvertTo-Json -Compress))

$headerB64 = ConvertTo-Base64Url -Bytes $headerJson
$payloadB64 = ConvertTo-Base64Url -Bytes $payloadJson
$dataToSign = "$headerB64.$payloadB64"

$hmac = [System.Security.Cryptography.HMACSHA512]::new([System.Text.Encoding]::UTF8.GetBytes($tokenSecret))
try {
    $signatureBytes = $hmac.ComputeHash([System.Text.Encoding]::UTF8.GetBytes($dataToSign))
} finally {
    $hmac.Dispose()
}

$signatureB64 = ConvertTo-Base64Url -Bytes $signatureBytes
$token = "$dataToSign.$signatureB64"

Write-Output $token
