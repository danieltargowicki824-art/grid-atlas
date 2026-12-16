param(
  [string]$ReportPath = "C:\GRID-ATLAS\data\raport-demo-ted-wszystkie.md",
  [string]$OutPath = "C:\GRID-ATLAS\data\leady-epc-aktywne.md",
  [string]$AfterDate = (Get-Date -Format "yyyy-MM-dd")
)

if (-not (Test-Path $ReportPath)) {
  throw "Nie znaleziono raportu wejściowego: $ReportPath"
}

$lines = [System.IO.File]::ReadAllLines($ReportPath, [System.Text.UTF8Encoding]::new($false))
$inOpen = $false
$active = foreach ($line in $lines) {
  if ($line -match "^##\s+.*otwarte") { $inOpen = $true; continue }
  if ($inOpen -and $line -match "^##\s+") { break }
  if ($inOpen -and $line.StartsWith("|") -and $line -notmatch "^\|\s*---" -and $line -notmatch "^\|\s*ID\b|^\|\s*Nr\b|^\|\s*Ogłoszenie\b") {
    $cols = $line.Trim("|").Split("|") | ForEach-Object { $_.Trim() }
    $idCol = $cols | Where-Object { $_ -match "\d{5,}-\d{4}" } | Select-Object -First 1
    $dateCols = @($cols | Where-Object { $_ -match "\d{4}-\d{2}-\d{2}" })
    if ($idCol -and $dateCols.Count -ge 1) {
      $id = if ($idCol -match "(\d{5,}-\d{4})") { $matches[1] } else { $idCol }
      $deadline = if ($dateCols.Count -ge 2) {
        if ($dateCols[1] -match "(\d{4}-\d{2}-\d{2})") { $matches[1] } else { $dateCols[1] }
      } else {
        if ($dateCols[0] -match "(\d{4}-\d{2}-\d{2})") { $matches[1] } else { $dateCols[0] }
      }
      if ($deadline -gt $AfterDate) {
        $textCols = @($cols | Where-Object { $_ -notmatch "\d{5,}-\d{4}" -and $_ -notmatch "^\d{4}-\d{2}-\d{2}" -and $_ -ne "" })
        $gmina = if ($textCols.Count -ge 1) { $textCols[0] } else { "nieokreślona" }
        $zam = if ($textCols.Count -ge 2) { $textCols[1] } else { "-" }
        $zakres = ($textCols | Select-Object -Last 1)
        $joined = $cols -join " "

        $kategoria = if ($joined -match "fotowolta|PV|magazyn.*energii|BESS" -and $joined -notmatch "klaster|wodor") {
          "PV i magazyny energii (BESS)"
        } elseif ($joined -match "110 kV|GPZ|stacj.*110|linii napowietrz|SN 15|MOP|ładowar|elektroenergetyczn") {
          "Sieci WN/SN, GPZ i infrastruktura ładowania"
        } elseif ($joined -match "ciepł|kotł|kogenerac|biometan|termicznego przekształcania|odpad") {
          "Ciepłownictwo, kogeneracja, biometan i ITPO"
        } else {
          "Klastry energii, wodór i pozostałe OZE"
        }

        [PSCustomObject]@{
          Id        = $id
          Termin    = $deadline
          Gmina     = $gmina
          Zam       = $zam
          Zakres    = $zakres
          Kategoria = $kategoria
          Link      = "https://ted.europa.eu/pl/notice/-/detail/$id"
        }
      }
    }
  }
}

$sorted = $active | Sort-Object Kategoria, Termin
$out = @(
  "# Aktywne leady EPC z TED (termin > $AfterDate)",
  "",
  "Wygenerowano z ``$(Split-Path $ReportPath -Leaf)``. Łącznie pozycji: **$($sorted.Count)**.",
  ""
)

foreach ($grp in ($sorted | Group-Object Kategoria)) {
  $out += "## $($grp.Name) ($($grp.Count))"
  $out += ""
  $out += "| ID TED | Termin | Gmina | Zamawiający | Zakres | Link |"
  $out += "| :--- | :--- | :--- | :--- | :--- | :--- |"
  foreach ($r in $grp.Group) {
    $out += "| ``$($r.Id)`` | $($r.Termin) | $($r.Gmina) | $($r.Zam) | $($r.Zakres) | [TED]($($r.Link)) |"
  }
  $out += ""
}

[System.IO.File]::WriteAllLines($OutPath, $out, [System.Text.UTF8Encoding]::new($false))
Write-Host "Zapisano $OutPath (pozycji: $($sorted.Count))"
$sorted | Group-Object Kategoria | Select-Object Name, Count | Format-Table -AutoSize