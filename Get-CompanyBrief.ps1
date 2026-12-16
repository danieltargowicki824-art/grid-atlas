param(
  [Parameter(Mandatory = $true)]
  [string]$Company,
  [string]$TrackerPath = "C:\GRID-ATLAS\data\outreach-epc-tracker.md",
  [string]$LeadsPath = "C:\GRID-ATLAS\data\leady-epc-aktywne.md"
)
if (-not (Test-Path $TrackerPath)) { throw "Brak pliku trackera: $TrackerPath" }
if (-not (Test-Path $LeadsPath)) { throw "Brak pliku leadow: $LeadsPath" }

$pipe = [char]124
$u8 = [System.Text.UTF8Encoding]::new($false)
$leadsMap = @{}

foreach ($line in [System.IO.File]::ReadAllLines($LeadsPath, $u8)) {
  if ($line.StartsWith($pipe) -and $line -match "(\d{5,}-\d{4})") {
    $id = $matches[1]
    $cols = foreach ($c in $line.Trim($pipe).Split($pipe)) { $c.Trim() }
    if ($cols.Count -ge 5) {
      $leadsMap[$id] = [PSCustomObject]@{
        Termin = $cols[1]
        Gmina  = $cols[2]
        Zam    = $cols[3]
        Zakres = $cols[4]
      }
    }
  }
}

$found = $false
foreach ($line in [System.IO.File]::ReadAllLines($TrackerPath, $u8)) {
  if ($line.StartsWith($pipe) -and $line -notmatch "^.\s*---" -and $line -notmatch "Firma EPC") {
    $cols = foreach ($c in $line.Trim($pipe).Split($pipe)) { $c.Trim() }
    $cleanName = ($cols[0] -replace "\*\*", "").Trim()
    if ($cleanName -match [regex]::Escape($Company.Trim()) -and $cols.Count -ge 7) {
      $found = $true
      Write-Host "=== BRIEF FIRMY EPC: $cleanName ==="
      Write-Host "Specjalizacja: $($cols[1])"
      Write-Host "Rola docelowa: $($cols[2])"
      Write-Host "Status:        $($cols[5])"
      Write-Host "Nastepny krok: $($cols[6])"
      $idMatches = [regex]::Matches($cols[3], "\d{5,}-\d{4}")
      Write-Host "Przypisane przetargi TED ($($idMatches.Count)):"
      foreach ($m in $idMatches) {
        $tid = $m.Value
        if ($leadsMap.ContainsKey($tid)) {
          $info = $leadsMap[$tid]
          Write-Host "  * $tid | Termin: $($info.Termin) | $($info.Gmina) | $($info.Zakres)"
        } else {
          Write-Host "  * $tid | (brak w aktywnych leadach - sprawdz w TED)"
        }
      }
      Write-Host ""
    }
  }
}

if (-not $found) {
  Write-Host "Nie znaleziono firmy pasujacej do '$Company'."
}