param(
  [string]$Time = "08:15",
  [string]$TaskName = "GRID-ATLAS-DailyOutreach"
)
$scriptPath = "C:\GRID-ATLAS\Run-DailyOutreach.ps1"
if (-not (Test-Path $scriptPath)) { throw "Brak skryptu: $scriptPath" }

$action = New-ScheduledTaskAction -Execute "powershell.exe" -Argument "-NoProfile -ExecutionPolicy Bypass -File `"$scriptPath`""
$trigger = New-ScheduledTaskTrigger -Daily -At $Time
$settings = New-ScheduledTaskSettingsSet -StartWhenAvailable -AllowStartIfOnBatteries -DontStopIfGoingOnBatteries

Register-ScheduledTask -TaskName $TaskName -Action $action -Trigger $trigger -Settings $settings -Force | Out-Null
Write-Host "Zarejestrowano codzienne zadanie '$TaskName' na godzine $Time -> $scriptPath"