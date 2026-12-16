param(
  [string]$LeadsPath = "C:\GRID-ATLAS\data\leady-epc-aktywne.md",
  [string]$TrackerPath = "C:\GRID-ATLAS\data\outreach-epc-tracker.md"
)
if (-not (Test-Path $LeadsPath)) { throw "Brak pliku leadow: $LeadsPath" }
if (-not (Test-Path $TrackerPath)) { throw "Brak pliku trackera: $TrackerPath" }

$pipe = [char]124
$u8 = [System.Text.UTF8Encoding]::new($false)
$trackerText = [System.IO.File]::ReadAllText($TrackerPath, $u8)
$rows = @()

foreach ($line in [System.IO.File]::ReadAllLines($LeadsPath, $u8)) {
  if ($line.StartsWith($pipe) -and $line -match "(\d{5,}-\d{4})") {
    $id = $matches[1]
    $cols = foreach ($c in $line.Trim($pipe).Split($pipe)) { $c.Trim() }
    $firmMatches = [regex]::Matches($trackerText, [regex]::Escape($id))
    if ($cols.Count -ge 5) {
      $rows += [PSCustomObject]@{
        Id      = $id
        Termin  = $cols[1]
        Gmina   = $cols[2]
        Firmy   = $firmMatches.Count
        Zakres  = $cols[4]
      }
    }
  }
}

Write-Host "=== POKRYCIE PRZETARGOW TED W LEJKU EPC ==="
if ($rows.Count -eq 0) {
  Write-Host "_Brak wpisow w $LeadsPath._"
} else {
  $rows | Sort-Object Termin, Id | Format-Table -AutoSize
}