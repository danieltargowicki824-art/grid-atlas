param(
  [string]$TrackerPath = "C:\GRID-ATLAS\data\outreach-epc-tracker.md",
  [string]$LeadsPath = "C:\GRID-ATLAS\data\leady-epc-aktywne.md",
  [string]$TaskName = "GRID-ATLAS-DailyOutreach"
)
$pipe = [char]124
$u8 = [System.Text.UTF8Encoding]::new($false)

$scripts = @(
  "Fetch-GridAtlas.ps1",
  "Export-EpcLeads.ps1",
  "Generate-OutreachMessages.ps1",
  "Mark-OutreachSent.ps1",
  "Generate-FollowUps.ps1",
  "Mark-FollowUpSent.ps1",
  "Mark-OutreachReply.ps1",
  "Export-EpcCsv.ps1",
  "Show-OutreachStatus.ps1",
  "Show-FunnelStats.ps1",
  "Run-DailyOutreach.ps1"
)

$missingScripts = $scripts | Where-Object { -not (Test-Path (Join-Path "C:\GRID-ATLAS" $_)) }
Write-Host "=== AUDYT POTOKU GRID-ATLAS ==="
Write-Host "Brakujace skrypty: $($missingScripts.Count)"
if ($missingScripts.Count -gt 0) { Write-Host "  -> $($missingScripts -join ', ')" }

$names = @()
$duplicates = @()
$waveCounts = @{}

if (Test-Path $TrackerPath) {
  foreach ($line in [System.IO.File]::ReadAllLines($TrackerPath, $u8)) {
    if ($line.StartsWith($pipe) -and $line -notmatch "^.\s*---" -and $line -notmatch "Firma EPC") {
      $cols = foreach ($c in $line.Trim($pipe).Split($pipe)) { $c.Trim() }
      if ($cols.Count -ge 7) {
        $name = ($cols[0] -replace "\*\*", "").Trim()
        if ($names -contains $name) { $duplicates += $name }
        $names += $name
        $wave = if ($cols[6] -match "(Fala \d+)") { $matches[1] } else { "Inne" }
        if (-not $waveCounts.ContainsKey($wave)) { $waveCounts[$wave] = 0 }
        $waveCounts[$wave]++
      }
    }
  }
}

Write-Host "Unikalne firmy w trackerze: $($names.Count) | Duplikaty: $($duplicates.Count)"
foreach ($k in ($waveCounts.Keys | Sort-Object)) {
  Write-Host "  * ${k}: $($waveCounts[$k]) firm"
}

$task = Get-ScheduledTask -TaskName $TaskName -ErrorAction SilentlyContinue
if ($task) {
  Write-Host "Zadanie Windows '$TaskName': AKTYWNE ($($task.State))"
} else {
  Write-Host "Zadanie Windows '$TaskName': NIEZAREJESTROWANE"
}