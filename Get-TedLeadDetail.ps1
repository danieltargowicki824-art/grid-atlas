param(
  [Parameter(Mandatory = $true)]
  [string]$TedId,
  [string]$LeadsPath = "C:\GRID-ATLAS\data\leady-epc-aktywne.md"
)
if (-not (Test-Path $LeadsPath)) { throw "Brak pliku leadow: $LeadsPath" }

$pipe = [char]124
$u8 = [System.Text.UTF8Encoding]::new($false)
$cleanId = $TedId.Trim()
$found = $false

foreach ($line in [System.IO.File]::ReadAllLines($LeadsPath, $u8)) {
  if ($line.StartsWith($pipe) -and $line -match [regex]::Escape($cleanId)) {
    $cols = foreach ($c in $line.Trim($pipe).Split($pipe)) { $c.Trim() }
    Write-Host "=== SZCZEGOLY POSTEPOWANIA TED: $cleanId ==="
    if ($cols.Count -ge 5) {
      Write-Host "ID:           $($cols[0] -replace [char]96, '')"
      Write-Host "Termin:       $($cols[1])"
      Write-Host "Lokalizacja:  $($cols[2])"
      Write-Host "Zamawiajacy:  $($cols[3])"
      Write-Host "Zakres:       $($cols[4])"
    } else {
      Write-Host $line
    }
    $found = $true
  }
}

if (-not $found) {
  Write-Host "Nie znaleziono ID '$cleanId' w pliku $LeadsPath"
}