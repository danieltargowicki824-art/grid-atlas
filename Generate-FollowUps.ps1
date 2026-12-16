param(
  [string]$LeadsPath = "C:\GRID-ATLAS\data\leady-epc-aktywne.md",
  [string]$TrackerPath = "C:\GRID-ATLAS\data\outreach-epc-tracker.md",
  [string]$OutPath = "C:\GRID-ATLAS\data\followup-epc-gotowe.md",
  [string]$Today = (Get-Date -Format "yyyy-MM-dd")
)

if (-not (Test-Path $LeadsPath)) { throw "Brak pliku leadow: $LeadsPath" }
if (-not (Test-Path $TrackerPath)) { throw "Brak pliku trackera: $TrackerPath" }

$pipe = [char]124
$mdash = [char]0x2014
$s_acute = [char]0x015B
$a_ogon = [char]0x0105
$e_ogon = [char]0x0119
$l_stroke = [char]0x0142
$o_acute = [char]0x00F3
$c_acute = [char]0x0107
$z_dot = [char]0x017C
$n_acute = [char]0x0144
$utf8NoBom = [System.Text.UTF8Encoding]::new($false)

$leadsMap = @{}
$allLeads = @()
foreach ($line in [System.IO.File]::ReadAllLines($LeadsPath, $utf8NoBom)) {
  if ($line.StartsWith($pipe) -and $line -match "(\d{5,}-\d{4})") {
    $rawCols = $line.Trim($pipe).Split($pipe)
    $cols = foreach ($c in $rawCols) { $c.Trim() }
    if ($cols.Count -ge 5) {
      $id = ($cols[0] -replace [char]96, "").Trim()
      $obj = [PSCustomObject]@{
        Id     = $id
        Termin = $cols[1]
        Gmina  = $cols[2]
        Zam    = $cols[3]
        Zakres = $cols[4]
      }
      $leadsMap[$id] = $obj
      $allLeads += $obj
    }
  }
}

$out = @(
  "# Gotowe follow-upy B2B (na dzie${n_acute}: $Today)",
  "",
  "Automatycznie uwzgl${e_ogon}dnia otwarte tematy z 1. wiadomo${s_acute}ci lub dobiera ${s_acute}wie${z_dot}e og${l_stroke}oszenia TED z tego samego profilu EPC.",
  ""
)

$count = 0
foreach ($line in [System.IO.File]::ReadAllLines($TrackerPath, $utf8NoBom)) {
  if ($line.StartsWith($pipe) -and $line -notmatch "^.\s*---" -and $line -notmatch "Firma EPC") {
    $rawCols = $line.Trim($pipe).Split($pipe)
    $cols = foreach ($c in $rawCols) { $c.Trim() }
    if ($cols.Count -ge 7 -and $cols[5] -match "Wyslano" -and $cols[6] -match "Follow-up\s+(\d{4}-\d{2}-\d{2})") {
      $dueDate = $matches[1]
      if ($dueDate -le $Today) {
        $firma = ($cols[0] -replace "\*\*", "").Trim()
        $spec = $cols[1]
        $rola = $cols[2]
        $idMatches = [regex]::Matches($cols[3], "\d{5,}-\d{4}")
        $ids = foreach ($m in $idMatches) { $m.Value }

        $stillOpen = @()
        foreach ($id in $ids) {
          if ($leadsMap.ContainsKey($id)) {
            $l = $leadsMap[$id]
            $stillOpen += "${id} ($($l.Zakres), termin: $($l.Termin))"
          }
        }

        $mode = "kontynuacja otwartych tematow"
        if ($stillOpen.Count -eq 0 -and $allLeads.Count -gt 0) {
          $pattern = if ($spec -match "PV|BESS") { "PV|fotowolta|magazyn|BESS" } elseif ($spec -match "Sieci|110|GPZ") { "110|GPZ|stacj|linia|elektroenerget" } else { "ciep|kocio|biometan|ITPO|kogenerac" }
          $matchedLeads = $allLeads | Where-Object { $_.Zakres -match $pattern } | Select-Object -First 2
          if (-not $matchedLeads) { $matchedLeads = $allLeads | Select-Object -First 2 }
          foreach ($ml in $matchedLeads) {
            $stillOpen += "$($ml.Id) ($($ml.Zakres), termin: $($ml.Termin))"
          }
          $mode = "nowe otwarte tematy z TED (pierwotne zamkniete)"
        }

        if ($stillOpen.Count -gt 0) {
          $listaStr = $stillOpen -join " oraz "
          $out += "## $($count + 1). $firma ($spec) $mdash $mode (termin: $dueDate)"
          $out += "* **Rola:** $rola"
          $out += ""
          $out += "Cze${s_acute}${c_acute} [Imi${e_ogon}],"
          $out += ""
          if ($mode -match "nowe") {
            $out += "podbijam kr${o_acute}tko wiadomo${s_acute}${c_acute} sprzed kilku dni $mdash w najnowszym monitoringu TED pojawi${l_stroke}y si${e_ogon} dwa otwarte tematy dok${l_stroke}adnie w profilu $firma ($spec): $listaStr."
          } else {
            $out += "podbijam kr${o_acute}tko wiadomo${s_acute}${c_acute} sprzed kilku dni $mdash z wymienionych temat${o_acute}w nadal otwarte pozostaj${a_ogon}: $listaStr."
          }
          $out += ""
          $out += "Je${s_acute}li ofertowaniem tego zakresu zajmuje si${e_ogon} u Was inna osoba w zespole, b${e_ogon}d${e_ogon} wdzi${e_ogon}czny za kr${o_acute}tkie wskazanie kontaktu."
          $out += ""
          $count++
        }
      }
    }
  }
}

if ($count -eq 0) {
  $out += "_Brak zaleg${l_stroke}ych follow-up${o_acute}w na dzie${n_acute} $Today._"
}

[System.IO.File]::WriteAllLines($OutPath, $out, $utf8NoBom)
Write-Host "Wygenerowano gotowych follow-upow: $count -> $OutPath"
