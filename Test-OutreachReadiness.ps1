param(
  [string]$Root = "C:\GRID-ATLAS"
)
$requiredFiles = @(
  "data\outreach-epc-tracker.md",
  "data\leady-epc-aktywne.md",
  "data\followup-epc-dzisiaj.md",
  "data\szkice-followup-epc.md",
  "Run-DailyOutreach.ps1",
  "Mark-FollowUpBatchSent.ps1",
  "Prepare-ClientPack.ps1"
)

Write-Host "=== TEST GOTOWOSCI OUTREACHU EPC ($Root) ==="
$missing = 0
foreach ($rel in $requiredFiles) {
  $full = Join-Path $Root $rel
  if (Test-Path $full) {
    Write-Host "  [OK]   $rel"
  } else {
    Write-Host "  [BRAK] $rel"
    $missing++
  }
}

$task = Get-ScheduledTask -TaskName "GRID-ATLAS-DailyOutreach" -ErrorAction SilentlyContinue
if ($task) {
  Write-Host "  [OK]   Harmonogram: GRID-ATLAS-DailyOutreach ($($task.State))"
} else {
  Write-Host "  [UWAGA] Brak zadania GRID-ATLAS-DailyOutreach"
}

Write-Host "Wynik kontroli plikow: brakujacych=$missing"