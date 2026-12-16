param(
  [string]$AsOfDate = "2026-12-21",
  [string]$Root = "C:\GRID-ATLAS"
)
$expDue = Join-Path $Root "Export-DueFollowUps.ps1"
$expDrafts = Join-Path $Root "Export-FollowUpDrafts.ps1"

if (-not (Test-Path $expDue)) { throw "Brak skryptu: $expDue" }
if (-not (Test-Path $expDrafts)) { throw "Brak skryptu: $expDrafts" }

& $expDue -AsOfDate $AsOfDate
& $expDrafts -AsOfDate $AsOfDate
Write-Host "Odswiezono kolejke i szkice follow-upow dla daty: $AsOfDate"