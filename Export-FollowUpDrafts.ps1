param(
  [string]$AsOfDate = (Get-Date -Format "yyyy-MM-dd"),
  [string]$TrackerPath = "C:\GRID-ATLAS\data\outreach-epc-tracker.md",
  [string]$LeadsPath = "C:\GRID-ATLAS\data\leady-epc-aktywne.md",
  [string]$OutPath = "C:\GRID-ATLAS\data\szkice-followup-epc.md"
)
if (-not (Test-Path $TrackerPath)) { throw "Brak pliku trackera: $TrackerPath" }
if (-not (Test-Path $LeadsPath)) { throw "Brak pliku leadow: $LeadsPath" }

$pipe = [char]124
$u8 = [System.Text.UTF8Encoding]::new($false)
$leadsInfo = @{}

foreach ($line in [System.IO.File]::ReadAllLines($LeadsPath, $u8)) {
  if ($line.StartsWith($pipe) -and $line -match "(\d{5,}-\d{4})") {
    $id = $matches[1]
    $cols = foreach ($c in $line.Trim($pipe).Split($pipe)) { $c.Trim() }
    if ($cols.Count -ge 5) {
      $leadsInfo[$id] = "$id (termin: $($cols[1]), $($cols[2]))"
    }
  }
}

$md = [System.Collections.Generic.List[string]]::new()
$md.Add("# Szkice follow-upow EPC (stan na $AsOfDate)")
$md.Add("")
$count = 0

foreach ($line in [System.IO.File]::ReadAllLines($TrackerPath, $u8)) {
  if ($line.StartsWith($pipe) -and $line -notmatch "^.\s*---" -and $line -notmatch "Firma EPC") {
    $cols = foreach ($c in $line.Trim($pipe).Split($pipe)) { $c.Trim() }
    if ($cols.Count -ge 7) {
      $status = $cols[5]
      $nextStep = $cols[6]
      $notReplied = ($status -notmatch "Odpowiedziano") -and ($status -notmatch "Follow-up")
      $dateMatch = [regex]::Match($nextStep, "\d{4}-\d{2}-\d{2}")
      $isDue = ($dateMatch.Success -and $dateMatch.Value -le $AsOfDate) -or ($nextStep -match "Fala \d+" -and $AsOfDate -ge "2026-12-21")

      if ($notReplied -and $isDue) {
        $firm = ($cols[0] -replace "\*\*", "").Trim()
        $ids = [regex]::Matches($cols[3], "\d{5,}-\d{4}") | ForEach-Object { $_.Value }
        $formatted = if ($ids.Count -gt 0) {
          ($ids | ForEach-Object { if ($leadsInfo.ContainsKey($_)) { $leadsInfo[$_] } else { $_ } }) -join "; "
        } else {
          "aktualne postepowania z zakresu $($cols[1])"
        }

        $count++
        $md.Add("## $count. $firm")
        $md.Add("")
        $md.Add("Dzien dobry,")
        $md.Add("")
        $md.Add("wracam z krotkim przypomnieniem dotyczacym wczesniejszej wiadomosci o zestawieniu postepowan z TED ($formatted).")
        $md.Add("Jesli interesuje Panstwa wyeksportowanie aktualnych ogloszen z zakresu $($cols[1]) w formie pliku CSV lub pod konkretny region, prosze o krotka odpowiedz - przygotuje gotowy pakiet.")
        $md.Add("")
        $md.Add("Pozdrawiam,")
        $md.Add("")
      }
    }
  }
}

if ($count -eq 0) {
  $md.Add("_Brak szkicow follow-upow dla daty $AsOfDate._")
}

[System.IO.File]::WriteAllLines($OutPath, $md, $u8)
Write-Host "Wyeksportowano szkicow ($count) -> $OutPath"