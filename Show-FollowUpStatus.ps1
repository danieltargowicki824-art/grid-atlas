param(
  [string]$TrackerPath = "C:\GRID-ATLAS\data\outreach-epc-tracker.md"
)
if (-not (Test-Path $TrackerPath)) { throw "Brak pliku trackera: $TrackerPath" }

$pipe = [char]124
$u8 = [System.Text.UTF8Encoding]::new($false)
$rows = @()

foreach ($line in [System.IO.File]::ReadAllLines($TrackerPath, $u8)) {
  if ($line.StartsWith($pipe) -and $line -notmatch "^.\s*---" -and $line -notmatch "Firma EPC") {
    $cols = foreach ($c in $line.Trim($pipe).Split($pipe)) { $c.Trim() }
    if ($cols.Count -ge 7) {
      $rows += [PSCustomObject]@{
        Firma    = ($cols[0] -replace "\*\*", "").Trim()
        Status   = $cols[5]
        Termin   = $cols[6]
      }
    }
  }
}

Write-Host "=== STATUS FOLLOW-UPOW I KOLEJNYCH KROKOW (21 FIRM EPC) ==="
$rows | Format-Table -AutoSize