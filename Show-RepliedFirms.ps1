param(
  [string]$TrackerPath = "C:\GRID-ATLAS\data\outreach-epc-tracker.md"
)
if (-not (Test-Path $TrackerPath)) { throw "Brak pliku trackera: $TrackerPath" }

$pipe = [char]124
$u8 = [System.Text.UTF8Encoding]::new($false)
$replied = @()

foreach ($line in [System.IO.File]::ReadAllLines($TrackerPath, $u8)) {
  if ($line.StartsWith($pipe) -and $line -notmatch "Firma EPC" -and (($line -replace "[\|\s:-]", "").Length -gt 0)) {
    $cols = foreach ($c in $line.Trim($pipe).Split($pipe)) { $c.Trim() }
    if ($cols.Count -ge 7 -and $cols[5] -match "Odpowiedziano") {
      $replied += [PSCustomObject]@{
        Firma    = ($cols[0] -replace "\*\*", "").Trim()
        Spec     = $cols[1]
        Numery   = ($cols[3] -replace [char]96, "").Trim()
        Status   = $cols[5]
        Kolejny  = $cols[6]
      }
    }
  }
}

Write-Host "=== FIRMY ZE STATUSEM ODPOWIEDZIANO ($($replied.Count)) ==="
if ($replied.Count -eq 0) {
  Write-Host "_Brak firm ze statusem Odpowiedziano._"
} else {
  $replied | Format-Table -AutoSize
}