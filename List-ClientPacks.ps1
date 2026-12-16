param(
  [string]$DataDir = "C:\GRID-ATLAS\data"
)
if (-not (Test-Path $DataDir)) { throw "Brak katalogu danych: $DataDir" }

$csvFiles = Get-ChildItem -Path $DataDir -Filter "*.csv" -ErrorAction SilentlyContinue | Sort-Object LastWriteTime -Descending
Write-Host "=== PACZKI CSV W KATALOGU DATA ($($csvFiles.Count)) ==="
if (-not $csvFiles -or $csvFiles.Count -eq 0) {
  Write-Host "_Brak wygenerowanych plikow CSV._"
} else {
  $csvFiles | Select-Object Name, Length, LastWriteTime | Format-Table -AutoSize
}