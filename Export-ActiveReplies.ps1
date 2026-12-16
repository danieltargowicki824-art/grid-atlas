param(
  [string]$TrackerPath = "C:\GRID-ATLAS\data\outreach-epc-tracker.md",
  [string]$OutPath = "C:\GRID-ATLAS\data\aktywne-odpowiedzi-epc.md"
)
if (-not (Test-Path $TrackerPath)) { throw "Brak pliku trackera: $TrackerPath" }

$pipe = [char]124
$u8 = [System.Text.UTF8Encoding]::new($false)
$today = Get-Date -Format "yyyy-MM-dd"
$active = @()

foreach ($line in [System.IO.File]::ReadAllLines($TrackerPath, $u8)) {
  if ($line.StartsWith($pipe) -and $line -notmatch "^.\s*---" -and $line -notmatch "Firma EPC") {
    $cols = foreach ($c in $line.Trim($pipe).Split($pipe)) { $c.Trim() }
    if ($cols.Count -ge 7 -and $cols[5] -match "Odpowiedziano") {
      $active += [PSCustomObject]@{
        Firma  = ($cols[0] -replace "\*\*", "").Trim()
        Spec   = $cols[1]
        Rola   = $cols[2]
        IdTed  = ($cols[3] -replace [char]96, "").Trim()
        Notatka = $cols[6]
      }
    }
  }
}

$md = [System.Collections.Generic.List[string]]::new()
$md.Add("# Aktywne odpowiedzi EPC ($today)")
$md.Add("")
if ($active.Count -eq 0) {
  $md.Add("_Brak firm ze statusem 'Odpowiedziano' na dzien $today._")
} else {
  foreach ($item in $active) {
    $md.Add("## $($item.Firma)")
    $md.Add("- **Specjalizacja:** $($item.Spec)")
    $md.Add("- **Kontakt / rola:** $($item.Rola)")
    $md.Add("- **Numery TED:** ``$($item.IdTed)``")
    $md.Add("- **Nastepny krok / notatka:** $($item.Notatka)")
    $md.Add("")
  }
}

[System.IO.File]::WriteAllLines($OutPath, $md, $u8)
Write-Host "Zapisano aktywne odpowiedzi ($($active.Count)) -> $OutPath"