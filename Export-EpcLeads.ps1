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
  if ($line -match "^## 1\. Ogłoszenia otwarte") { $inOpen = $true; continue }
  if ($line -match "^## 2\.") { break }
  if ($inOpen -and $line -match "^\|\s*(\d+-\d{4})\s*\|\s*([^|]+)\|\s*([^|]+)\|\s*([^|]+)\|\s*([^|]+)\|\s*([^|]+)\|\s*([^|]+)\|") {
    $deadline = $matches[3].Trim()
    if ($deadline -gt $AfterDate) {
      $zakres = $matches[7].Trim()
      $zam = $matches[5].Trim()
      $kategoria = if ($zakres -match "fotowolta|PV|magazyn.*energii|BESS" -and $zakres -notmatch "klaster|wodor") {
        "PV i magazyny energii (BESS)"
      } elseif ($zakres -match "110 kV|GPZ|stacj.*110|linii napowietrz|SN 15|MOP|ładowar|elektroenergetyczn") {
        "Sieci WN/SN, GPZ i infrastruktura ładowania"
      } elseif ($zakres -match "ciepł|kotł|kogenerac|biometan|termicznego przekształcania|odpad") {
        "Ciepłownictwo, kogeneracja, biometan i ITPO"
      } else {
        "Klastry energii, wodór i pozostałe OZE"
      }
      [PSCustomObject]@{
        Id        = $matches[1].Trim()
        Termin    = $deadline
        Gmina     = $matches[4].Trim()
        Zam       = $zam
        Pewnosc   = $matches[6].Trim()
        Zakres    = $zakres
        Kategoria = $kategoria
        Link      = "https://ted.europa.eu/pl/notice/-/detail/$($matches[1].Trim())"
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