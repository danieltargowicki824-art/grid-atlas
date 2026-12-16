param(
  [string]$Root = "C:\GRID-ATLAS"
)
$u8 = [System.Text.UTF8Encoding]::new($false)
$reportsDir = Join-Path $Root "data\raporty"

Write-Host "=== OSTATNIA AKTYWNOSC GRID-ATLAS ==="
if (Test-Path $reportsDir) {
  $latestReport = Get-ChildItem -Path $reportsDir -Filter "*.md" | Sort-Object LastWriteTime -Descending | Select-Object -First 1
  if ($latestReport) {
    Write-Host "Najnowszy raport: $($latestReport.Name) ($($latestReport.LastWriteTime))"
  } else {
    Write-Host "Brak raportow w $reportsDir"
  }
}

$task = Get-ScheduledTask -TaskName "GRID-ATLAS-DailyOutreach" -ErrorAction SilentlyContinue
if ($task) {
  $info = Get-ScheduledTaskInfo -TaskName "GRID-ATLAS-DailyOutreach" -ErrorAction SilentlyContinue
  Write-Host "Harmonogram GRID-ATLAS-DailyOutreach: $($task.State) | Ostatnie uruchomienie: $($info.LastRunTime) | Nastepne: $($info.NextRunTime)"
}

if (Test-Path (Join-Path $Root ".git")) {
  Write-Host "--- Ostatnie commity ---"
  git -C $Root log -n 5 --oneline
}