param(
  [string]$TrackerPath = "C:\GRID-ATLAS\data\outreach-epc-tracker.md",
  [string]$MessagesPath = "C:\GRID-ATLAS\data\wiadomosci-epc-gotowe.md"
)

$pipe = [char]124
$utf8NoBom = [System.Text.UTF8Encoding]::new($false)

if (Test-Path $TrackerPath) {
  Write-Host "=== PODSUMOWANIE TRACKERA EPC ==="
  foreach ($line in [System.IO.File]::ReadAllLines($TrackerPath, $utf8NoBom)) {
    if ($line.StartsWith($pipe) -and $line -notmatch "^.\s*---" -and $line -notmatch "Firma EPC") {
      $rawCols = $line.Trim($pipe).Split($pipe)
      $cols = foreach ($c in $rawCols) { $c.Trim() }
      if ($cols.Count -ge 6) {
        $firma = ($cols[0] -replace "\*\*", "").Trim()
        $spec = $cols[1]
        $status = $cols[5]
        $nextStep = if ($cols.Count -ge 7) { $cols[6] } else { "" }
        Write-Host (" - {0,-24} | {1,-26} | {2,-22} | {3}" -f $firma, $spec, $status, $nextStep)
      }
    }
  }
  Write-Host ""
}

if (Test-Path $MessagesPath) {
  Write-Host "=== GOTOWE WIADOMOSCI DO WYSLANIA ==="
  Get-Content $MessagesPath -Encoding utf8
} else {
  Write-Host "Brak pliku wiadomosci: $MessagesPath"
}
