param(
  [string]$TrackerPath = "C:\GRID-ATLAS\data\outreach-epc-tracker.md"
)
if (-not (Test-Path $TrackerPath)) { throw "Brak pliku trackera: $TrackerPath" }

$pipe = [char]124
$u8 = [System.Text.UTF8Encoding]::new($false)
$pending = @()

foreach ($line in [System.IO.File]::ReadAllLines($TrackerPath, $u8)) {
  if ($line.StartsWith($pipe) -and $line -notmatch "Firma EPC" -and (($line -replace "[\|\s:-]", "").Length -gt 0)) {
    $cols = foreach ($c in $line.Trim($pipe).Split($pipe)) { $c.Trim() }
    if ($cols.Count -ge 7 -and $cols[5] -notmatch "Odpowiedziano" -and $cols[5] -notmatch "Follow-up") {
      $pending += [PSCustomObject]@{
        Firma   = ($cols[0] -replace "\*\*", "").Trim()
        Numery  = ($cols[3] -replace [char]96, "").Trim()
        Termin  = $cols[6]
      }
    }
  }
}

Write-Host "=== FIRMY OCZEKUJACE NA FOLLOW-UP I PRZYPISANE TED ($($pending.Count)) ==="
$pending | Format-Table -AutoSize