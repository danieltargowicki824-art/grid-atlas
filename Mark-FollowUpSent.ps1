param(
  [Parameter(Mandatory = $true)]
  [string]$Company,
  [int]$NextDays = 7,
  [string]$TrackerPath = "C:\GRID-ATLAS\data\outreach-epc-tracker.md"
)

if (-not (Test-Path $TrackerPath)) { throw "Brak pliku trackera: $TrackerPath" }

$pipe = [char]124
$today = Get-Date -Format "yyyy-MM-dd"
$nextDue = (Get-Date).AddDays($NextDays).ToString("yyyy-MM-dd")
$utf8NoBom = [System.Text.UTF8Encoding]::new($false)
$rawLines = [System.IO.File]::ReadAllLines($TrackerPath, $utf8NoBom)
$updated = $false

$newLines = foreach ($line in $rawLines) {
  if ($line.StartsWith($pipe) -and $line -notmatch "^.\s*---" -and $line -notmatch "Firma EPC") {
    $rawCols = $line.Trim($pipe).Split($pipe)
    $cols = foreach ($c in $rawCols) { $c.Trim() }
    $cleanName = ($cols[0] -replace "\*\*", "").Trim()
    if ($cleanName -ieq $Company.Trim() -and $cols.Count -ge 7) {
      $cols[5] = "Follow-up wyslany ($today)"
      $cols[6] = "Kolejny kontakt $nextDue"
      $updated = $true
      $pipe + " " + ($cols -join " $pipe ") + " " + $pipe
      continue
    }
  }
  $line
}

if (-not $updated) { throw "Nie znaleziono firmy w trackerze: $Company" }

[System.IO.File]::WriteAllLines($TrackerPath, $newLines, $utf8NoBom)
Write-Host "Odnotowano follow-up dla '$Company' ($today) -> kolejny kontakt: $nextDue"
