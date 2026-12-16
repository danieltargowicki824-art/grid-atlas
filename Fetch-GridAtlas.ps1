$ErrorActionPreference = "SilentlyContinue"
$url = "http://localhost:3000/"
$port = 3000
$appDir = "C:\GRID-ATLAS\apps\web"
$startedTemp = $false
$proc = $null

$listening = Get-NetTCPConnection -LocalPort $port -State Listen -ErrorAction SilentlyContinue
if (-not $listening) {
    $proc = Start-Process -FilePath "npm.cmd" `
        -ArgumentList "run", "dev", "--", "-H", "localhost", "-p", "$port" `
        -WorkingDirectory $appDir `
        -PassThru `
        -WindowStyle Hidden
    $startedTemp = $true

    $deadline = (Get-Date).AddSeconds(30)
    while ((Get-Date) -lt $deadline) {
        Start-Sleep -Milliseconds 700
        if (Get-NetTCPConnection -LocalPort $port -State Listen -ErrorAction SilentlyContinue) {
            break
        }
    }
}

Invoke-WebRequest -Uri $url -TimeoutSec 45 -UseBasicParsing | Out-Null

if ($startedTemp -and $proc) {
    Stop-Process -Id $proc.Id -Force -ErrorAction SilentlyContinue
}

# Automatyczna aktualizacja paczki leadów pod outreach EPC
$epcScript = Join-Path $PSScriptRoot "Export-EpcLeads.ps1"
if (Test-Path $epcScript) {
  & $epcScript
}
# Automatyczna aktualizacja gotowych wiadomosci pod outreach EPC
$msgScript = Join-Path $PSScriptRoot "Generate-OutreachMessages.ps1"
if (Test-Path $msgScript) {
  & $msgScript
}

$statusScript = Join-Path $PSScriptRoot "Show-OutreachStatus.ps1"
if (Test-Path $statusScript) { & $statusScript }
