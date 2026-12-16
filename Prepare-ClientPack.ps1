param(
  [Parameter(Mandatory = $true)]
  [string]$Company,
  [string]$Keyword = "",
  [string]$Note = "Zainteresowani - wyslano zestawienie CSV"
)
$root = "C:\GRID-ATLAS"
$slug = ($Company.ToLower() -replace "[^a-z0-9]+", "-").Trim("-")
$outCsv = Join-Path $root "data\eksport-$slug.csv"

& (Join-Path $root "Mark-OutreachReply.ps1") -Company $Company -Note $Note
& (Join-Path $root "Export-EpcCsv.ps1") -Keyword $Keyword -OutCsv $outCsv
& (Join-Path $root "Show-FunnelStats.ps1")

Write-Host "Gotowy pakiet dla '$Company' -> $outCsv"