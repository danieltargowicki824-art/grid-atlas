param(
  [Parameter(Mandatory = $true)]
  [string]$Name,
  [Parameter(Mandatory = $true)]
  [string]$Spec,
  [string]$Role = "Dyrektor Rozwoju / Ofertowania",
  [string]$TedIds = "",
  [string]$Wave = "Fala 4",
  [string]$TrackerPath = "C:\GRID-ATLAS\data\outreach-epc-tracker.md"
)
if (-not (Test-Path $TrackerPath)) { throw "Brak pliku trackera: $TrackerPath" }

$pipe = [char]124
$u8 = [System.Text.UTF8Encoding]::new($false)
$lines = [System.Collections.Generic.List[string]]::new()
foreach ($l in [System.IO.File]::ReadAllLines($TrackerPath, $u8)) { $lines.Add($l) }

$exists = $lines | Where-Object { $_ -match [regex]::Escape($Name.Trim()) }
if ($exists) {
  Write-Host "Firma '$Name' juz istnieje w trackerze - pominieto."
  return
}

$formattedIds = ($TedIds.Trim() -replace "\s*,\s*", ", ")
$row = "$pipe **$($Name.Trim())** $pipe $($Spec.Trim()) $pipe $($Role.Trim()) $pipe ``$formattedIds`` $pipe - $pipe Gotowe do wysylki $pipe $($Wave.Trim()) $pipe"
$lines.Add($row)

[System.IO.File]::WriteAllLines($TrackerPath, $lines, $u8)
Write-Host "Dodano firme '$Name' ($Wave) do $TrackerPath"