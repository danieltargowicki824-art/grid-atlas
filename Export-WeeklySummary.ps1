param(
  [string]$TrackerPath = "C:\GRID-ATLAS\data\outreach-epc-tracker.md",
  [string]$LeadsPath = "C:\GRID-ATLAS\data\leady-epc-aktywne.md",
  [string]$OutDir = "C:\GRID-ATLAS\data\raporty"
)
if (-not (Test-Path $TrackerPath)) { throw "Brak trackera: $TrackerPath" }
if (-not (Test-Path $LeadsPath)) { throw "Brak pliku leadow: $LeadsPath" }
if (-not (Test-Path $OutDir)) { New-Item -ItemType Directory -Path $OutDir | Out-Null }

$pipe = [char]124
$u8 = [System.Text.UTF8Encoding]::new($false)
$today = Get-Date -Format "yyyy-MM-dd"
$outFile = Join-Path $OutDir "raport-epc-$today.md"

$stats = @{ Total = 0; Sent = 0; FollowUp = 0; Replied = 0; Ready = 0 }
$repliedList = @()

foreach ($line in [System.IO.File]::ReadAllLines($TrackerPath, $u8)) {
  if ($line.StartsWith($pipe) -and $line -notmatch "^.\s*---" -and $line -notmatch "Firma EPC") {
    $cols = foreach ($c in $line.Trim($pipe).Split($pipe)) { $c.Trim() }
    if ($cols.Count -ge 7) {
      $stats.Total++
      $name = ($cols[0] -replace "\*\*", "").Trim()
      if ($cols[5] -match "Odpowiedziano") {
        $stats.Replied++
        $repliedList += "- **$name** ($($cols[1])) - $($cols[6])"
      }
      elseif ($cols[5] -match "Follow-up") { $stats.FollowUp++ }
      elseif ($cols[5] -match "Wyslano") { $stats.Sent++ }
      elseif ($cols[5] -match "Gotowe") { $stats.Ready++ }
    }
  }
}

$activeLeads = @()
foreach ($line in [System.IO.File]::ReadAllLines($LeadsPath, $u8)) {
  if ($line.StartsWith($pipe) -and $line -match "(\d{5,}-\d{4})") {
    $cols = foreach ($c in $line.Trim($pipe).Split($pipe)) { $c.Trim() }
    if ($cols.Count -ge 5) {
      $activeLeads += [PSCustomObject]@{
        Id     = ($cols[0] -replace [char]96, "").Trim()
        Termin = $cols[1]
        Gmina  = $cols[2]
        Zakres = $cols[4]
      }
    }
  }
}

$md = [System.Collections.Generic.List[string]]::new()
$md.Add("# Raport operacyjny GRID-ATLAS ($today)")
$md.Add("")
$md.Add("## 1. Metryki lejka EPC")
$md.Add("- **Lacznie firm w bazie:** $($stats.Total)")
$md.Add("- **Wyslano (oczekuje na follow-up):** $($stats.Sent)")
$md.Add("- **Po follow-upie:** $($stats.FollowUp)")
$md.Add("- **Odpowiedzi z rynku:** $($stats.Replied)")
$md.Add("- **Kolejka do wysylki:** $($stats.Ready)")
$md.Add("")
$md.Add("## 2. Aktywne rozmowy / odpowiedzi")
if ($repliedList.Count -gt 0) {
  foreach ($r in $repliedList) { $md.Add($r) }
} else {
  $md.Add("_Brak zarejestrowanych odpowiedzi na dzien $today._")
}
$md.Add("")
$md.Add("## 3. Aktywne postepowania TED w bazie ($($activeLeads.Count))")
foreach ($l in ($activeLeads | Select-Object -First 15)) {
  $md.Add("- ``$($l.Id)`` | Termin: **$($l.Termin)** | $($l.Gmina) | $($l.Zakres)")
}

[System.IO.File]::WriteAllLines($outFile, $md, $u8)
Write-Host "Zapisano raport tygodniowy -> $outFile"