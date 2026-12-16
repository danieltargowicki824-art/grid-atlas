param(
  [string]$Root = "C:\GRID-ATLAS"
)
$u8 = [System.Text.UTF8Encoding]::new($false)
$today = Get-Date -Format "yyyy-MM-dd"
$trackerPath = Join-Path $Root "data\outreach-epc-tracker.md"
$leadsPath = Join-Path $Root "data\leady-epc-aktywne.md"
$pipe = [char]124

Write-Host "=== PORANNY BRIEFING EPC ($today) ==="

if (Test-Path $trackerPath) {
  $total = 0; $sent = 0; $replied = 0; $fu = 0
  foreach ($line in [System.IO.File]::ReadAllLines($trackerPath, $u8)) {
    if ($line.StartsWith($pipe) -and $line -notmatch "^.\s*---" -and $line -notmatch "Firma EPC") {
      $cols = foreach ($c in $line.Trim($pipe).Split($pipe)) { $c.Trim() }
      if ($cols.Count -ge 6) {
        $total++
        if ($cols[5] -match "Wyslano") { $sent++ }
        if ($cols[5] -match "Odpowiedziano") { $replied++ }
        if ($cols[5] -match "Follow-up") { $fu++ }
      }
    }
  }
  Write-Host "Firmy EPC: lacznie=$total | wyslane=$sent | follow-up=$fu | odpowiedzi=$replied"
}

if (Test-Path $leadsPath) {
  $leadCount = 0
  foreach ($line in [System.IO.File]::ReadAllLines($leadsPath, $u8)) {
    if ($line.StartsWith($pipe) -and $line -match "\d{5,}-\d{4}") { $leadCount++ }
  }
  Write-Host "Aktywne ogloszenia TED w lejku: $leadCount"
}

$dueFile = Join-Path $Root "data\followup-epc-dzisiaj.md"
if (Test-Path $dueFile) {
  Write-Host "Plik kolejki follow-upow: $dueFile"
}