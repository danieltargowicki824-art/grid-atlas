param(
  [string]$Keyword = "",
  [string]$LeadsPath = "C:\GRID-ATLAS\data\leady-epc-aktywne.md",
  [string]$OutCsv = "C:\GRID-ATLAS\data\leady-epc-eksport.csv"
)

if (-not (Test-Path $LeadsPath)) { throw "Brak pliku leadow: $LeadsPath" }

$pipe = [char]124
$utf8NoBom = [System.Text.UTF8Encoding]::new($false)
$utf8Bom = [System.Text.UTF8Encoding]::new($true)

$rows = @("ID_TED;Termin_skladania;Lokalizacja;Zamawiajacy;Zakres;Link_TED")
$count = 0

foreach ($line in [System.IO.File]::ReadAllLines($LeadsPath, $utf8NoBom)) {
  if ($line.StartsWith($pipe) -and $line -match "(\d{5,}-\d{4})") {
    $rawCols = $line.Trim($pipe).Split($pipe)
    $cols = foreach ($c in $rawCols) { ($c -replace [char]96, "").Replace(";", ",").Trim() }
    if ($cols.Count -ge 5) {
      $joined = $cols -join " "
      if ([string]::IsNullOrWhiteSpace($Keyword) -or $joined -match [regex]::Escape($Keyword)) {
        $id = $cols[0]
        $link = "https://ted.europa.eu/pl/notice/-/detail/$id"
        $rows += "$id;$($cols[1]);$($cols[2]);$($cols[3]);$($cols[4]);$link"
        $count++
      }
    }
  }
}

[System.IO.File]::WriteAllLines($OutCsv, $rows, $utf8Bom)
Write-Host "Wyeksportowano $count leadow EPC do: $OutCsv (filtr: '$Keyword')"
