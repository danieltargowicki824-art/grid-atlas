param(
  [Parameter(Mandatory = $true)]
  [string]$Company,
  [string]$TrackerPath = "C:\GRID-ATLAS\data\outreach-epc-tracker.md",
  [string]$LeadsPath = "C:\GRID-ATLAS\data\leady-epc-aktywne.md"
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

foreach ($line in [System.IO.File]::ReadAllLines($TrackerPath, $u8)) {
  if ($line.StartsWith($pipe) -and $line -notmatch "^.\s*---" -and $line -notmatch "Firma EPC") {
    $cols = foreach ($c in $line.Trim($pipe).Split($pipe)) { $c.Trim() }
    $firm = ($cols[0] -replace "\*\*", "").Trim()
    if ($firm -ieq $Company.Trim() -and $cols.Count -ge 4) {
      $ids = [regex]::Matches($cols[3], "\d{5,}-\d{4}") | ForEach-Object { $_.Value }
      $formatted = if ($ids.Count -gt 0) {
        ($ids | ForEach-Object { if ($leadsInfo.ContainsKey($_)) { $leadsInfo[$_] } else { $_ } }) -join "; "
      } else {
        "aktualne postepowania z zakresu $($cols[1])"
      }

      Write-Host "=== SZKIC FOLLOW-UPU: $firm ==="
      Write-Host "Dzien dobry,"
      Write-Host "wracam z krotkim przypomnieniem dotyczacym wczesniejszej wiadomosci o zestawieniu postepowan z TED ($formatted)."
      Write-Host "Jesli interesuje Panstwa wyeksportowanie aktualnych ogloszen z zakresu $($cols[1]) w formie pliku CSV lub pod konkretny region, prosze o krotka odpowiedz - przygotuje gotowy pakiet."
      Write-Host "Pozdrawiam,"
      return
    }
  }
}

throw "Nie znaleziono firmy '$Company' w trackerze."