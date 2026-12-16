param(
  [string]$Subject = "GRID ATLAS: nowe przetargi energetyczne",
  [string]$Body = "Sprawdź aktualną listę na http://localhost:3000/"
)
$user = $env:GRID_GMAIL_USER
$pass = $env:GRID_GMAIL_APP_PASS
$to = $env:GRID_ALERT_TO
if (-not $user -or -not $pass -or -not $to) {
  throw "Ustaw zmienne środowiskowe GRID_GMAIL_USER, GRID_GMAIL_APP_PASS i GRID_ALERT_TO."
}
$sec = ConvertTo-SecureString $pass -AsPlainText -Force
$cred = New-Object System.Management.Automation.PSCredential($user, $sec)
Send-MailMessage -From $user -To $to -Subject $Subject -Body $Body -SmtpServer "smtp.gmail.com" -Port 587 -UseSsl -Credential $cred -Encoding UTF8
"Wysłano powiadomienie do $to"
