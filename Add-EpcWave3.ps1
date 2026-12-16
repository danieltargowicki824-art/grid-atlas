param(
  [string]$LeadsPath = "C:\GRID-ATLAS\data\leady-epc-aktywne.md",
  [string]$TrackerPath = "C:\GRID-ATLAS\data\outreach-epc-tracker.md"
)
if (-not (Test-Path $LeadsPath)) { throw "Brak pliku leadow: $LeadsPath" }
if (-not (Test-Path $TrackerPath)) { throw "Brak pliku trackera: $TrackerPath" }
$pipe = [char]124
$utf8NoBom = [System.Text.UTF8Encoding]::new($false)
$activeIds = @()
foreach ($line in [System.IO.File]::ReadAllLines($LeadsPath, $utf8NoBom)) {
  if ($line.StartsWith($pipe) -and $line -match "(\d{5,}-\d{4})") {
    $activeIds += $matches[1]
  }
}
$activeIds = $activeIds | Select-Object -Unique
if ($activeIds.Count -eq 0) { throw "Brak aktywnych ID TED w $LeadsPath" }
$id1 = $activeIds[0]
$id2 = if ($activeIds.Count -gt 1) { $activeIds[1] } else { $activeIds[0] }
$id3 = if ($activeIds.Count -gt 2) { $activeIds[2] } else { $activeIds[0] }
$id4 = if ($activeIds.Count -gt 3) { $activeIds[3] } else { $activeIds[1] }
$wave3 = @(
  @{ Name = "WPIP Construction (OZE / BESS)"; Spec = "PV + BESS"; Role = "Dyrektor Rozwoju OZE / EPC"; Ids = "$id1, $id2" },
  @{ Name = "Keno Energy (BESS / PV)"; Spec = "PV + BESS"; Role = "Head of Utility Scale / BESS"; Ids = "$id1, $id3" },
  @{ Name = "Energa Invest (Grupa ORLEN)"; Spec = "Sieci WN / GPZ / Cieplownictwo"; Role = "Kierownik Dzialu Przygotowania Ofert"; Ids = "$id2, $id3" },
  @{ Name = "Tauron Serwis / Dystrybucja EPC"; Spec = "Sieci WN / 110 kV / GPZ"; Role = "Dyrektor Kontraktowania / Inwestycji"; Ids = "$id2, $id4" },
  @{ Name = "Grupa Azoty Polskie Konsorcjum Chemiczne"; Spec = "Cieplownictwo / Wodor / ITPO"; Role = "Dyrektor Handlowy / Ofertowania"; Ids = "$id3, $id4" },
  @{ Name = "Rafako Engineering (Energetyka / Wodor)"; Spec = "Cieplownictwo / Kogeneracja / Wodor"; Role = "Business Development Manager"; Ids = "$id1, $id4" }
)
$trackerLines = [System.Collections.Generic.List[string]]::new()
foreach ($l in [System.IO.File]::ReadAllLines($TrackerPath, $utf8NoBom)) {
  $trackerLines.Add($l)
}
$added = 0
foreach ($firm in $wave3) {
  $exists = $trackerLines | Where-Object { $_ -match [regex]::Escape($firm.Name) }
  if (-not $exists) {
    $row = "$pipe **$($firm.Name)** $pipe $($firm.Spec) $pipe $($firm.Role) $pipe ``$($firm.Ids)`` $pipe - $pipe Gotowe do wysylki $pipe Fala 3 $pipe"
    $trackerLines.Add($row)
    $added++
  }
}
[System.IO.File]::WriteAllLines($TrackerPath, $trackerLines, $utf8NoBom)
Write-Host "Dodano nowych firm EPC (Fala 3): $added"
