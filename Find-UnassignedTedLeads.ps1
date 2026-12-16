param(
  [string]$TrackerPath = "C:\GRID-ATLAS\data\outreach-epc-tracker.md",
  [string]$LeadsPath = "C:\GRID-ATLAS\data\leady-epc-aktywne.md"
)
if (-not (Test-Path $TrackerPath)) { throw "Brak pliku trackera: $TrackerPath" }
if (-not (Test-Path $LeadsPath)) { throw "Brak pliku leadow: $LeadsPath" }

$pipe = [char]124
$u8 = [System.Text.UTF8Encoding]::new($false)
$assignedIds = [System.Collections.Generic.HashSet[string]]::new()

foreach ($line in [System.IO.File]::ReadAllLines($TrackerPath, $u8)) {
  if ($line.StartsWith($pipe) -and $line -notmatch "^.\s*---" -and $line -notmatch "Firma EPC") {
    $cols = foreach ($c in $line.Trim($pipe).Split($pipe)) { $c.Trim() }
    if ($cols.Count -ge 4) {
      foreach ($m in [regex]::Matches($cols[3], "\d{5,}-\d{4}")) {
        [void]$assignedIds.Add($m.Value)
      }
    }
  }
}

$unassigned = @()
foreach ($line in [System.IO.File]::ReadAllLines($LeadsPath, $u8)) {
  if ($line.StartsWith($pipe) -and $line -match "(\d{5,}-\d{4})") {
    $id = $matches[1]
    if (-not $assignedIds.Contains($id)) {
      $cols = foreach ($c in $line.Trim($pipe).Split($pipe)) { $c.Trim() }
      if ($cols.Count -ge 5) {
        $unassigned += [PSCustomObject]@{
          Id     = $id
          Termin = $cols[1]
          Gmina  = $cols[2]
          Zakres = $cols[4]
        }
      }
    }
  }
}

Write-Host "=== AKTYWNE OGLOSZENIA TED BEZ PRZYPISANEJ FIRMY EPC ($($unassigned.Count)) ==="
if ($unassigned.Count -eq 0) {
  Write-Host "Wszystkie aktywne ogloszenia TED sa przypisane do co najmniej jednej firmy."
} else {
  $unassigned | Format-Table -AutoSize
}