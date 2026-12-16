param(
  [string]$TrackerPath = "C:\GRID-ATLAS\data\outreach-epc-tracker.md",
  [string]$LeadsPath = "C:\GRID-ATLAS\data\leady-epc-aktywne.md",
  [string]$MsgPath = "C:\GRID-ATLAS\data\wiadomosci-epc-gotowe.md",
  [string]$FollowUpPath = "C:\GRID-ATLAS\data\followup-epc-gotowe.md",
  [string]$Today = (Get-Date -Format "yyyy-MM-dd")
)

$pipe = [char]124
$utf8NoBom = [System.Text.UTF8Encoding]::new($false)

$sentCount = 0
$readyCount = 0
$dueFollowUps = 0

if (Test-Path $TrackerPath) {
  foreach ($line in [System.IO.File]::ReadAllLines($TrackerPath, $utf8NoBom)) {
    if ($line.StartsWith($pipe) -and $line -notmatch "^.\s*---" -and $line -notmatch "Firma EPC") {
      $rawCols = $line.Trim($pipe).Split($pipe)
      $cols = foreach ($c in $rawCols) { $c.Trim() }
      if ($cols.Count -ge 6) {
        if ($cols[5] -match "Wyslano") {
          $sentCount++
          if ($cols.Count -ge 7 -and $cols[6] -match "Follow-up\s+(\d{4}-\d{2}-\d{2})") {
            if ($matches[1] -le $Today) { $dueFollowUps++ }
          }
        } elseif ($cols[5] -match "Gotowe") {
          $readyCount++
        }
      }
    }
  }
}

Write-Host "=== STATUS OUTREACHU EPC ($Today) ==="
Write-Host "Wyslano (fala 1): $sentCount | Do wyslania: $readyCount | Follow-up <= dzis: $dueFollowUps"
Write-Host "Leady EPC: $(Test-Path $LeadsPath) | Wiadomosci: $(Test-Path $MsgPath) | Follow-upy: $(Test-Path $FollowUpPath)"
