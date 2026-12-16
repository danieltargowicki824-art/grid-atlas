param(
  [string]$LeadsPath = "C:\GRID-ATLAS\data\leady-epc-aktywne.md",
  [string]$Today = (Get-Date -Format "yyyy-MM-dd")
)
if (-not (Test-Path $LeadsPath)) { throw "Brak pliku leadow: $LeadsPath" }

$pipe = [char]124
$u8 = [System.Text.UTF8Encoding]::new($false)
$rawLines = [System.IO.File]::ReadAllLines($LeadsPath, $u8)
$kept = [System.Collections.Generic.List[string]]::new()
$removed = 0

foreach ($line in $rawLines) {
  if ($line.StartsWith($pipe) -and $line -match "(\d{5,}-\d{4})") {
    $cols = foreach ($c in $line.Trim($pipe).Split($pipe)) { $c.Trim() }
    if ($cols.Count -ge 2 -and $cols[1] -match "(\d{4}-\d{2}-\d{2})") {
      $deadline = $matches[1]
      if ($deadline -lt $Today) {
        $removed++
        continue
      }
    }
  }
  $kept.Add($line)
}

[System.IO.File]::WriteAllLines($LeadsPath, $kept, $u8)
Write-Host "Usunieto przeterminowanych przetargow TED (< $Today): $removed | Pozostalo wierszy: $($kept.Count)"