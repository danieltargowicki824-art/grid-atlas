param(
  [switch]$SkipTedFetch,
  [string]$Today = (Get-Date -Format "yyyy-MM-dd")
)

$root = $PSScriptRoot
Set-Location $root

if (-not $SkipTedFetch) {
  $fetchScript = Join-Path $root "Fetch-GridAtlas.ps1"
  if (Test-Path $fetchScript) { & $fetchScript }
} else {
  $exportScript = Join-Path $root "Export-EpcLeads.ps1"
  if (Test-Path $exportScript) { & $exportScript }
  $msgScript = Join-Path $root "Generate-OutreachMessages.ps1"
  if (Test-Path $msgScript) { & $msgScript }
}

$followUpScript = Join-Path $root "Generate-FollowUps.ps1"
if (Test-Path $followUpScript) {
  & $followUpScript -Today $Today
}

$statusScript = Join-Path $root "Show-OutreachStatus.ps1"
if (Test-Path $statusScript) {
  & $statusScript -Today $Today
}

$pruneScript = Join-Path $root "Prune-ExpiredTedLeads.ps1"
if (Test-Path $pruneScript) { & $pruneScript -Today $Today }
$summaryScript = Join-Path $root "Export-WeeklySummary.ps1"
if (Test-Path $summaryScript) { & $summaryScript }
$dueExportScript = Join-Path $root "Export-DueFollowUps.ps1"
if (Test-Path $dueExportScript) { & $dueExportScript -AsOfDate $Today }