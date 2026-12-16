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

foreach ($c in ($targets | Select-Object -Unique)) {
  & $markFu -Company $c
}