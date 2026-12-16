param(
  [string]$TrackerPath = "C:\GRID-ATLAS\data\outreach-epc-tracker.md"
)
if (-not (Test-Path $TrackerPath)) { throw "Brak pliku trackera: $TrackerPath" }

$pipe = [char]124
$u8 = [System.Text.UTF8Encoding]::new($false)
$counts = @{}

foreach ($line in [System.IO.File]::ReadAllLines($TrackerPath, $u8)) {
  if ($line.StartsWith($pipe) -and $line -notmatch "^.\s*---" -and $line -notmatch "Firma EPC") {
    $cols = foreach ($c in $line.Trim($pipe).Split($pipe)) { $c.Trim() }
    if ($cols.Count -ge 2) {
      $spec = $cols[1]
      if (-not $counts.ContainsKey($spec)) { $counts[$spec] = 0 }
      $counts[$spec]++
    }
  }
}

Write-Host "=== PODZIAL FIRM EPC WG SPECJALIZACJI ==="
foreach ($k in ($counts.Keys | Sort-Object)) {
  Write-Host "  * ${k}: $($counts[$k])"
}