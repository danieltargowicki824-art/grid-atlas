param(
  [string]$Root = "C:\GRID-ATLAS",
  [string]$BackupDir = "C:\GRID-ATLAS\data\backups"
)
$stamp = Get-Date -Format "yyyy-MM-dd_HHmm"
$dest = Join-Path $BackupDir $stamp
New-Item -ItemType Directory -Path $dest -Force | Out-Null

$files = @(
  "data\outreach-epc-tracker.md",
  "data\leady-epc-aktywne.md",
  "data\wiadomosci-epc-gotowe.md",
  "data\aktywne-odpowiedzi-epc.md"
)

$copied = 0
foreach ($rel in $files) {
  $src = Join-Path $Root $rel
  if (Test-Path $src) {
    Copy-Item -Path $src -Destination $dest -Force
    $copied++
  }
}

Write-Host "Zapisano kopie zapasowa ($copied plikow) -> $dest"