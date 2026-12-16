param(
  [string]$TrackerPath = "C:\GRID-ATLAS\data\outreach-epc-tracker.md"
)
if (-not (Test-Path $TrackerPath)) { throw "Brak pliku trackera: $TrackerPath" }

$pipe = [char]124
$u8 = [System.Text.UTF8Encoding]::new($false)
$allIds = [System.Collections.Generic.HashSet[string]]::new()
$totalRefs = 0

foreach ($line in [System.IO.File]::ReadAllLines($TrackerPath, $u8)) {
  if ($line.StartsWith($pipe) -and $line -notmatch "^.\s*---" -and $line -notmatch "Firma EPC") {
    $cols = foreach ($c in $line.Trim($pipe).Split($pipe)) { $c.Trim() }
    if ($cols.Count -ge 4) {
      $matchesList = [regex]::Matches($cols[3], "\d{5,}-\d{4}")
      foreach ($m in $matchesList) {
        $totalRefs++
        [void]$allIds.Add($m.Value)
      }
    }
  }
}

Write-Host "=== POWIAZANIA TED W TRACKERZE EPC ==="
Write-Host "  * Laczna liczba przypisan (z powtorzeniami miedzy firmami): $totalRefs"
Write-Host "  * Liczba unikalnych numerow TED:                           $($allIds.Count)"