param(
  [Parameter(Mandatory = $true)]
  [string]$CsvName,
  [string]$DataDir = "C:\GRID-ATLAS\data",
  [int]$MaxLines = 15
)
$fullPath = if ([System.IO.Path]::IsPathRooted($CsvName)) { $CsvName } else { Join-Path $DataDir $CsvName }
if (-not (Test-Path $fullPath)) { throw "Brak pliku CSV: $fullPath" }

$u8 = [System.Text.UTF8Encoding]::new($false)
$lines = [System.IO.File]::ReadAllLines($fullPath, $u8)
Write-Host "=== PODGLAD CSV: $fullPath (wierszy: $($lines.Count)) ==="
$lines | Select-Object -First $MaxLines | ForEach-Object { Write-Host $_ }