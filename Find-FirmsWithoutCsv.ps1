param(
  [string]$TrackerPath = "C:\GRID-ATLAS\data\outreach-epc-tracker.md",
  [string]$DataDir = "C:\GRID-ATLAS\data"
)
if (-not (Test-Path $TrackerPath)) { throw "Brak pliku trackera: $TrackerPath" }

$pipe = [char]124
$u8 = [System.Text.UTF8Encoding]::new($false)
$csvNames = @()
if (Test-Path $DataDir) {
  $csvNames = Get-ChildItem -Path $DataDir -Filter "*.csv" -ErrorAction SilentlyContinue | ForEach-Object { $_.BaseName.ToLowerInvariant() }
}

$missingCsvFirms = @()
foreach ($line in [System.IO.File]::ReadAllLines($TrackerPath, $u8)) {
  if ($line.StartsWith($pipe) -and $line -notmatch "Firma EPC" -and (($line -replace "[\|\s:-]", "").Length -gt 0)) {
    $cols = foreach ($c in $line.Trim($pipe).Split($pipe)) { $c.Trim() }
    if ($cols.Count -ge 6) {
      $firm = ($cols[0] -replace "\*\*", "").Trim()
      $slug = ($firm.ToLowerInvariant() -replace "[^a-z0-9]+", "-").Trim("-")
      $hasCsv = $false
      foreach ($cn in $csvNames) {
        if ($slug.Length -gt 2 -and $cn -match [regex]::Escape($slug.Split("-")[0])) {
          $hasCsv = $true
          break
        }
      }
      if (-not $hasCsv) {
        $missingCsvFirms += [PSCustomObject]@{
          Firma  = $firm
          Status = $cols[5]
        }
      }
    }
  }
}

Write-Host "=== FIRMY EPC BEZ DOPASOWANEGO PLIKU CSV ($($missingCsvFirms.Count)) ==="
$missingCsvFirms | Format-Table -AutoSize