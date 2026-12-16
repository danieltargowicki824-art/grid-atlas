param(
  [string]$LeadsPath = "C:\GRID-ATLAS\data\leady-epc-aktywne.md",
  [int]$DaysAhead = 14,
  [string]$Today = (Get-Date -Format "yyyy-MM-dd")
)
if (-not (Test-Path $LeadsPath)) { throw "Brak pliku leadow: $LeadsPath" }

$pipe = [char]124
$u8 = [System.Text.UTF8Encoding]::new($false)
$baseDate = [datetime]::ParseExact($Today, "yyyy-MM-dd", $null)
$limitDate = $baseDate.AddDays($DaysAhead).ToString("yyyy-MM-dd")
$items = @()

foreach ($line in [System.IO.File]::ReadAllLines($LeadsPath, $u8)) {
  if ($line.StartsWith($pipe) -and $line -match "(\d{5,}-\d{4})") {
    $cols = foreach ($c in $line.Trim($pipe).Split($pipe)) { $c.Trim() }
    if ($cols.Count -ge 5 -and $cols[1] -match "(\d{4}-\d{2}-\d{2})") {
      $deadline = $matches[1]
      if ($deadline -ge $Today -and $deadline -le $limitDate) {
        $items += [PSCustomObject]@{
          Termin  = $deadline
          Id      = ($cols[0] -replace [char]96, "").Trim()
          Gmina   = $cols[2]
          Zakres  = $cols[4]
        }
      }
    }
  }
}

$sorted = $items | Sort-Object Termin, Id
Write-Host "=== PILNE TERMINY TED ($Today .. $limitDate) ==="
if ($sorted.Count -eq 0) {
  Write-Host "_Brak przetargow z terminem w najblizszych $DaysAhead dniach._"
} else {
  $sorted | Format-Table -AutoSize
}