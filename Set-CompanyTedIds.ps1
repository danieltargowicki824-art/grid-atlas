param(
  [Parameter(Mandatory = $true)]
  [string]$Company,
  [Parameter(Mandatory = $true)]
  [string]$TedIds,
  [string]$TrackerPath = "C:\GRID-ATLAS\data\outreach-epc-tracker.md"
)
if (-not (Test-Path $TrackerPath)) { throw "Brak pliku trackera: $TrackerPath" }

$pipe = [char]124
$u8 = [System.Text.UTF8Encoding]::new($false)
$rawLines = [System.IO.File]::ReadAllLines($TrackerPath, $u8)
$updated = $false
$formattedIds = ($TedIds.Trim() -replace "\s*,\s*", ", ")

$newLines = foreach ($line in $rawLines) {
  if ($line.StartsWith($pipe) -and $line -notmatch "^.\s*---" -and $line -notmatch "Firma EPC") {
    $cols = foreach ($c in $line.Trim($pipe).Split($pipe)) { $c.Trim() }
    $cleanName = ($cols[0] -replace "\*\*", "").Trim()
    if ($cleanName -ieq $Company.Trim() -and $cols.Count -ge 4) {
      $cols[3] = [char]96 + $formattedIds + [char]96
      $updated = $true
      "$pipe " + ($cols -join " $pipe ") + " $pipe"
      continue
    }
  }
  $line
}

if (-not $updated) { throw "Nie znaleziono firmy '$Company' w trackerze." }

[System.IO.File]::WriteAllLines($TrackerPath, $newLines, $u8)
Write-Host "Zaktualizowano ID TED dla '$Company' -> $formattedIds"