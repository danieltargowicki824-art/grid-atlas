param(
  [Parameter(Mandatory = $true)]
  [string[]]$Companies,
  [string]$Root = "C:\GRID-ATLAS"
)
$markFu = Join-Path $Root "Mark-FollowUpSent.ps1"
if (-not (Test-Path $markFu)) { throw "Brak skryptu: $markFu" }

foreach ($c in $Companies) {
  & $markFu -Company $c
}