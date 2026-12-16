param(
  [string]$TrackerPath = "C:\GRID-ATLAS\data\outreach-epc-tracker.md",
  [string]$LeadsPath = "C:\GRID-ATLAS\data\leady-epc-aktywne.md"
)
if (-not (Test-Path $TrackerPath)) { throw "Brak pliku trackera: $TrackerPath" }
if (-not (Test-Path $LeadsPath)) { throw "Brak pliku leadow: $LeadsPath" }

$pipe = [char]124
$u8 = [System.Text.UTF8Encoding]::new($false)
$activeIds = @{}

foreach ($line in [System.IO.File]::ReadAllLines($LeadsPath, $u8)) {
  if ($line.StartsWith($pipe) -and $line -match "(\d{5,}-\d{4})") {
    $activeIds[$matches[1]] = $true
  }
}

$missingAny = 0
$staleIdsTotal = 0

Write-Host "=== AUDYT PRZYPISAN TED W TRACKERZE EPC ==="
foreach ($line in [System.IO.File]::ReadAllLines($TrackerPath, $u8)) {
  if ($line.StartsWith($pipe) -and $line -notmatch "^.\s*---" -and $line -notmatch "Firma EPC") {
    $cols = foreach ($c in $line.Trim($pipe).Split($pipe)) { $c.Trim() }
    if ($cols.Count -ge 4) {
      $firm = ($cols[0] -replace "\*\*", "").Trim()
      $ids = [regex]::Matches($cols[3], "\d{5,}-\d{4}") | ForEach-Object { $_.Value }
      if ($ids.Count -eq 0) {
        $missingAny++
        Write-Host "  [BRAK ID] $firm"
      } else {
        $stale = @($ids | Where-Object { -not $activeIds.ContainsKey($_) })
        if ($stale.Count -gt 0) {
          $staleIdsTotal += $stale.Count
          Write-Host "  [POZA AKTYWNYMI] $firm -> $($stale -join ', ')"
        }
      }
    }
  }
}

Write-Host "Podsumowanie audytu: firm bez ID=$missingAny | ID spoza aktywnych leadow=$staleIdsTotal"