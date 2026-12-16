param(
  [string]$DueDate = "2026-12-21",
  [string]$TrackerPath = "C:\GRID-ATLAS\data\outreach-epc-tracker.md"
)
if (-not (Test-Path $TrackerPath)) { throw "Brak pliku trackera: $TrackerPath" }

$pipe = [char]124
$u8 = [System.Text.UTF8Encoding]::new($false)
$dueList = @()

foreach ($line in [System.IO.File]::ReadAllLines($TrackerPath, $u8)) {
  if ($line.StartsWith($pipe) -and $line -notmatch "^.\s*---" -and $line -notmatch "Firma EPC") {
    $cols = foreach ($c in $line.Trim($pipe).Split($pipe)) { $c.Trim() }
    if ($cols.Count -ge 7) {
      $status = $cols[5]
      $nextStep = $cols[6]
      $notReplied = ($status -notmatch "Odpowiedziano") -and ($status -notmatch "Follow-up")
      $matchesDate = ($nextStep -match [regex]::Escape($DueDate.Trim())) -or ($nextStep -match "Fala \d+")
      if ($notReplied -and $matchesDate) {
        $dueList += [PSCustomObject]@{
          Firma   = ($cols[0] -replace "\*\*", "").Trim()
          Spec    = $cols[1]
          Status  = $status
          Termin  = $nextStep
        }
      }
    }
  }
}

Write-Host "=== FOLLOW-UPY DO WYSYLKI (TERMIN: $DueDate) ==="
if ($dueList.Count -eq 0) {
  Write-Host "Brak firm oczekujacych na follow-up dla terminu $DueDate."
} else {
  $dueList | Format-Table -AutoSize
  $namesOnly = ($dueList | ForEach-Object { $_.Firma }) -join ", "
  Write-Host "Lista nazw do Mark-FollowUpBatchSent.ps1:"
  Write-Host "  $namesOnly"
}