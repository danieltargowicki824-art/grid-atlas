param(
  [string]$ReportsDir = "C:\GRID-ATLAS\data\raporty",
  [int]$Top = 10
)
if (-not (Test-Path $ReportsDir)) {
  Write-Host "Brak katalogu raportow: $ReportsDir"
  return
}

$files = Get-ChildItem -Path $ReportsDir -Filter "*.md" | Sort-Object LastWriteTime -Descending | Select-Object -First $Top
Write-Host "=== HISTORIA RAPORTOW OPERACYJNYCH (OSTATNIE $($files.Count)) ==="
if (-not $files -or $files.Count -eq 0) {
  Write-Host "_Brak raportow w $ReportsDir._"
} else {
  $files | Select-Object Name, Length, LastWriteTime | Format-Table -AutoSize
}