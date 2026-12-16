param(
  [Parameter(Mandatory = $true)]
  [string]$TedId,
  [string]$TrackerPath = "C:\GRID-ATLAS\data\outreach-epc-tracker.md"
)
if (-not (Test-Path $TrackerPath)) { throw "Brak pliku trackera: $TrackerPath" }

$pipe = [char]124
$u8 = [System.Text.UTF8Encoding]::new($false)
$cleanId = $TedId.Trim()
$matched = @()

foreach ($line in [System.IO.File]::ReadAllLines($TrackerPath, $u8)) {
  if ($line.StartsWith($pipe) -and $line -notmatch "^.\s*---" -and $line -notmatch "Firma EPC" -and $line -match [regex]::Escape($cleanId)) {
    $cols = foreach ($c in $line.Trim($pipe).Split($pipe)) { $c.Trim() }
    if ($cols.Count -ge 6) {
      $matched += [PSCustomObject]@{
        Firma  = ($cols[0] -replace "\*\*", "").Trim()
        Spec   = $cols[1]
        Status = $cols[5]
        IdTed  = ($cols[3] -replace [char]96, "").Trim()
      }
    }
  }
}

Write-Host "=== FIRMY EPC POWIAZANE Z TED ID: $cleanId ==="
if ($matched.Count -eq 0) {
  Write-Host "Brak firm przypisanych do $cleanId."
} else {
  $matched | Format-Table -AutoSize
}