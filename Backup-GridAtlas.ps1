$ErrorActionPreference = "Stop"
$src = "C:\GRID-ATLAS"
$desktop = [Environment]::GetFolderPath("Desktop")
$stamp = Get-Date -Format "yyyy-MM-dd_HH-mm"
$destZip = Join-Path $desktop "GRID-ATLAS-backup-$stamp.zip"
$stage = Join-Path $env:TEMP "grid-atlas-stage-$stamp"

New-Item -ItemType Directory -Path $stage -Force | Out-Null
robocopy $src $stage /E /XD node_modules .next .git /XF *.tsbuildinfo | Out-Null
Compress-Archive -Path "$stage\*" -DestinationPath $destZip -Force
Remove-Item -Path $stage -Recurse -Force
Write-Host "Zapisano kopię: $destZip"
