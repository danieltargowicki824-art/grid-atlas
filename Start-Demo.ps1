# GRID ATLAS - wersja demo dla testerów (hasło + bez /pse, /projekty, /export, /read, /powiadomienia)
$web = 'C:\GRID-ATLAS\apps\web'
if (-not (Test-Path "$web\proxy.ts")) { Write-Host 'Brak proxy.ts - najpierw krok 1.'; return }
if (Get-NetTCPConnection -LocalPort 3000 -State Listen -ErrorAction SilentlyContinue) {
  Write-Host 'Port 3000 jest zajęty. Zamknij najpierw okno z serwerem (npm run dev) i uruchom ponownie.'; return
}
$cf = (Get-Command cloudflared -ErrorAction SilentlyContinue).Source
if (-not $cf) { $cf = Read-Host 'Podaj pełną ścieżkę do cloudflared.exe' }
if (-not (Test-Path $cf)) { Write-Host 'Nie znaleziono cloudflared.'; return }

$sec = Read-Host 'Wymyśl hasło dla testerów (min. 8 znaków)' -AsSecureString
$pw = [Runtime.InteropServices.Marshal]::PtrToStringAuto([Runtime.InteropServices.Marshal]::SecureStringToBSTR($sec))
if ($pw.Length -lt 8) { Write-Host 'Hasło za krótkie.'; return }
$env:DEMO_MODE = '1'
$env:DEMO_PASSWORD = $pw

Set-Location $web
Write-Host 'Buduję wersję produkcyjną (chwilę potrwa)...'
npm.cmd run build
if ($LASTEXITCODE -ne 0) { Write-Host 'Build się nie udał - STOP.'; return }

$srv = Start-Process npm.cmd -ArgumentList 'exec','--','next','start','-H','127.0.0.1','-p','3000' -PassThru -WindowStyle Minimized
Start-Sleep -Seconds 8
Write-Host ''
Write-Host 'Dla testera: login = dowolny (np. test), hasło = to, które wpisałeś.'
Write-Host 'Poniżej pojawi się adres https://...trycloudflare.com - wyślij go testerowi.'
Write-Host 'ZAKOŃCZENIE: naciśnij Ctrl+C w tym oknie.'
try { & $cf tunnel --url http://127.0.0.1:3000 --protocol http2 }
finally {
  taskkill /PID $srv.Id /T /F | Out-Null
  Remove-Item Env:DEMO_PASSWORD -ErrorAction SilentlyContinue
  Remove-Item Env:DEMO_MODE -ErrorAction SilentlyContinue
  Write-Host 'Serwer i tunel zatrzymane.'
}