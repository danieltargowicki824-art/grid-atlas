$ErrorActionPreference = "Stop"
$appDir = "C:\GRID-ATLAS\apps\web"
$url = "http://localhost:3000/"
$port = 3000

$alreadyListening = Get-NetTCPConnection -LocalPort $port -State Listen -ErrorAction SilentlyContinue
if (-not $alreadyListening) {
    Start-Process -FilePath "npm.cmd" `
        -ArgumentList "run", "dev", "--", "-H", "localhost", "-p", "$port" `
        -WorkingDirectory $appDir

    $deadline = (Get-Date).AddSeconds(30)
    while ((Get-Date) -lt $deadline) {
        Start-Sleep -Milliseconds 600
        if (Get-NetTCPConnection -LocalPort $port -State Listen -ErrorAction SilentlyContinue) {
            break
        }
    }
}

Start-Process $url
