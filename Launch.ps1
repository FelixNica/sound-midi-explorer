$ErrorActionPreference = 'Stop'
$nodeExecutable = (Get-Command node -ErrorAction Stop).Source
$config = Get-Content -LiteralPath (Join-Path $PSScriptRoot 'config.json') -Raw | ConvertFrom-Json
$portNumber = if ($env:PORT) { [int]$env:PORT } else { [int]$config.port }
$appUrl = "http://127.0.0.1:$portNumber"
$ready = $false
try { $health = Invoke-RestMethod "$appUrl/api/health" -TimeoutSec 2; if ($health.appDir -ne $PSScriptRoot) { throw 'Another studio is using this port. Change port in config.json.' }; $ready = $true } catch { if ($_.Exception.Message -like 'Another studio*') { throw } }
if (!$ready) {
    Start-Process -FilePath $nodeExecutable -ArgumentList ('"' + (Join-Path $PSScriptRoot 'server.cjs') + '"') -WorkingDirectory $PSScriptRoot -WindowStyle Hidden -RedirectStandardOutput (Join-Path $PSScriptRoot 'server.log') -RedirectStandardError (Join-Path $PSScriptRoot 'server-error.log')
    for ($attempt=0; $attempt -lt 30; $attempt++) { Start-Sleep -Milliseconds 200; try { $health=Invoke-RestMethod "$appUrl/api/health" -TimeoutSec 1; if ($health.appDir -eq $PSScriptRoot) { $ready=$true; break } } catch {} }
}
if (!$ready) { throw 'Studio could not start. Read server-error.log.' }
$chromeCandidates = @((Join-Path $env:ProgramFiles 'Google\Chrome\Application\chrome.exe'),(Join-Path ([Environment]::GetEnvironmentVariable('ProgramFiles(x86)')) 'Google\Chrome\Application\chrome.exe'),(Join-Path $env:LOCALAPPDATA 'Google\Chrome\Application\chrome.exe'))
$chrome = $chromeCandidates | Where-Object { Test-Path -LiteralPath $_ } | Select-Object -First 1
if ($chrome) { Start-Process -FilePath $chrome -ArgumentList $appUrl } else { Start-Process $appUrl }
