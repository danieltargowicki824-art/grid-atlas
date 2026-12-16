param(
  [string]$TrackerPath = "C:\GRID-ATLAS\data\outreach-epc-tracker.md",
  [string]$DataDir = "C:\GRID-ATLAS\data"
)
if (-not (Test-Path $TrackerPath)) { throw "Brak pliku trackera: $TrackerPath" }

$pipe = [char]124
$u8 = [System.Text.UTF8Encoding]::new($false)
$total = 0
$replied = 0
$followUpSent = 0

foreach ($line in [System.IO.File]::ReadAllLines($TrackerPath, $u8)) {
  if ($line.StartsWith($pipe) -and $line -notmatch "^.\s*---" -and $line -notmatch "Firma EPC") {
    $cols = foreach ($c in $line.Trim($pipe).Split($pipe)) { $c.Trim() }
    if ($cols.Count -ge 6) {
      $total++
      if ($cols[5] -match "Odpowiedziano") { $replied++ }
      if ($cols[5] -match "Follow-up") { $followUpSent++ }
    }
  }
}

$csvCount = (Get-ChildItem -Path $DataDir -Filter "*.csv" -ErrorAction SilentlyContinue | Measure-Object).Count

Write-Host "=== KONWERSJA I WYSYLKI EPC ==="
Write-Host "  * Lacznie firm w trackerze: $total"
Write-Host "  * Status 'Odpowiedziano':   $replied"
Write-Host "  * Status 'Follow-up':       $followUpSent"
Write-Host "  * Wygenerowane pliki CSV:   $csvCount"