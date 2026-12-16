param(
  [Parameter(Mandatory = $true)]
  [string]$Query,
  [string]$LeadsPath = "C:\GRID-ATLAS\data\leady-epc-aktywne.md"
)
if (-not (Test-Path $LeadsPath)) { throw "Brak pliku leadow: $LeadsPath" }

$pipe = [char]124
$u8 = [System.Text.UTF8Encoding]::new($false)
$matchesList = @()

foreach ($line in [System.IO.File]::ReadAllLines($LeadsPath, $u8)) {
  if ($line.StartsWith($pipe) -and $line -match "(\d{5,}-\d{4})" -and $line -match [regex]::Escape($Query.Trim())) {
    $cols = foreach ($c in $line.Trim($pipe).Split($pipe)) { $c.Trim() }
    if ($cols.Count -ge 5) {
      $matchesList += [PSCustomObject]@{
        Id      = ($cols[0] -replace [char]96, "").Trim()
        Termin  = $cols[1]
        Gmina   = $cols[2]
        Zakres  = $cols[4]
      }
    }
  }
}

Write-Host "=== WYNIKI WYSZUKIWANIA TED: '$Query' ($($matchesList.Count)) ==="
if ($matchesList.Count -eq 0) {
  Write-Host "Brak dopasowan w $LeadsPath."
} else {
  $matchesList | Format-Table -AutoSize
}