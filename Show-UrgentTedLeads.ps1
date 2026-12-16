param(
  [string]$LeadsPath = "C:\GRID-ATLAS\data\leady-epc-aktywne.md",
  [int]$Top = 10
)
if (-not (Test-Path $LeadsPath)) { throw "Brak pliku leadow: $LeadsPath" }

$pipe = [char]124
$u8 = [System.Text.UTF8Encoding]::new($false)
$items = @()

foreach ($line in [System.IO.File]::ReadAllLines($LeadsPath, $u8)) {
  if ($line.StartsWith($pipe) -and $line -match "(\d{5,}-\d{4})") {
    $id = $matches[1]
    $cols = foreach ($c in $line.Trim($pipe).Split($pipe)) { $c.Trim() }
    if ($cols.Count -ge 5) {
      $dateMatch = [regex]::Match($cols[1], "\d{4}-\d{2}-\d{2}")
      $sortDate = if ($dateMatch.Success) { $dateMatch.Value } else { "9999-12-31" }
      $items += [PSCustomObject]@{
        Termin    = $sortDate
        IdTed     = $id
        Zamawiaj  = $cols[2]
        Zakres    = $cols[4]
      }
    }
  }
}

Write-Host "=== NAJPILNIEJSZE TERMINY W LEJKU TED (TOP $Top) ==="
$items | Sort-Object Termin, IdTed | Select-Object -First $Top | Format-Table -AutoSize