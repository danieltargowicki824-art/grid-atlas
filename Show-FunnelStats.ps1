param([string]$TrackerPath = "C:\GRID-ATLAS\data\outreach-epc-tracker.md")
if (-not (Test-Path $TrackerPath)) { throw "Brak trackera: $TrackerPath" }
$pipe = [char]124
$u8 = [System.Text.UTF8Encoding]::new($false)
$stats = @{ Total = 0; Ready = 0; Sent = 0; FollowUp = 0; Replied = 0 }
foreach ($line in [System.IO.File]::ReadAllLines($TrackerPath, $u8)) {
  if ($line.StartsWith($pipe) -and $line -notmatch "Firma EPC" -and (($line -replace "[\|\s:-]", "").Length -gt 0)) {
    $cols = foreach ($c in $line.Trim($pipe).Split($pipe)) { $c.Trim() }
    if ($cols.Count -ge 6) {
      $stats.Total++
      if ($cols[5] -match "Odpowiedziano") { $stats.Replied++ }
      elseif ($cols[5] -match "Follow-up") { $stats.FollowUp++ }
      elseif ($cols[5] -match "Wyslano") { $stats.Sent++ }
      elseif ($cols[5] -match "Gotowe") { $stats.Ready++ }
    }
  }
}
Write-Host "=== LEJEK OUTREACHU EPC ==="
Write-Host "Lacznie firm: $($stats.Total) | Do wyslania: $($stats.Ready) | Wyslano: $($stats.Sent) | Po follow-upie: $($stats.FollowUp) | Odpowiedzi: $($stats.Replied)"