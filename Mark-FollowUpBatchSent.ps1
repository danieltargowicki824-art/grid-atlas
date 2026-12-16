param(
  [Parameter(Mandatory = $true)]
  [string[]]$Companies
)
$Root = "C:\GRID-ATLAS"
$markFu = Join-Path $Root "Mark-FollowUpSent.ps1"
if (-not (Test-Path $markFu)) { throw "Brak skryptu: $markFu" }

$targets = foreach ($item in $Companies) {
  foreach ($part in ($item -split "\s*,\s*")) {
    $clean = $part.Trim()
    if ($clean -ne "") { $clean }
  }
}

$ok = 0
$failed = 0

foreach ($c in ($targets | Select-Object -Unique)) {
  try {
    & $markFu -Company $c
    $ok++
  }
  catch {
    Write-Warning "Pominieto '$c': $($_.Exception.Message)"
    $failed++
  }
}

Write-Host "Podsumowanie follow-upow: zaktualizowano=$ok | bledy/brak=$failed"