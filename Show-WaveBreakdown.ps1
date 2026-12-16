param(
  [string]$TrackerPath = "C:\GRID-ATLAS\data\outreach-epc-tracker.md"
)
if (-not (Test-Path $TrackerPath)) { throw "Brak pliku trackera: $TrackerPath" }

$pipe = [char]124
$u8 = [System.Text.UTF8Encoding]::new($false)
$waves = @{}

foreach ($line in [System.IO.File]::ReadAllLines($TrackerPath, $u8)) {
  if ($line.StartsWith($pipe) -and $line -notmatch "^.\s*---" -and $line -notmatch "Firma EPC") {
    $cols = foreach ($c in $line.Trim($pipe).Split($pipe)) { $c.Trim() }
    if ($cols.Count -ge 7) {
      $wave = if ($cols[6] -match "(Fala \d+)") { $matches[1] } else { "Inne / Termin" }
      if (-not $waves.ContainsKey($wave)) { $waves[$wave] = 0 }
      $waves[$wave]++
    }
  }
}

Write-Host "=== ROZKLAD WPISOW W TRACKERZE (FALE / TERMINY) ==="
foreach ($k in ($waves.Keys | Sort-Object)) {
  Write-Host "  * ${k}: $($waves[$k])"
}