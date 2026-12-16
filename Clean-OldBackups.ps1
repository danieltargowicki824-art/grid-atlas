param(
  [string]$BackupDir = "C:\GRID-ATLAS\data\backups",
  [int]$KeepDays = 14
)
if (-not (Test-Path $BackupDir)) {
  Write-Host "Brak katalogu kopii: $BackupDir"
  return
}

$cutoff = (Get-Date).AddDays(-$KeepDays)
$oldItems = Get-ChildItem -Path $BackupDir -Force -ErrorAction SilentlyContinue | Where-Object { $_.LastWriteTime -lt $cutoff }
$removed = 0

foreach ($item in $oldItems) {
  Remove-Item -Path $item.FullName -Recurse -Force -ErrorAction SilentlyContinue
  $removed++
}

Write-Host "Czyszczenie kopii starszych niz $KeepDays dni: usunieto=$removed"