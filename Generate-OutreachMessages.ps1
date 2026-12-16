param(
  [string]$LeadsPath = "C:\GRID-ATLAS\data\leady-epc-aktywne.md",
  [string]$TrackerPath = "C:\GRID-ATLAS\data\outreach-epc-tracker.md",
  [string]$OutPath = "C:\GRID-ATLAS\data\wiadomosci-epc-gotowe.md"
)

if (-not (Test-Path $LeadsPath)) { throw "Brak pliku leadów: $LeadsPath" }
if (-not (Test-Path $TrackerPath)) { throw "Brak pliku trackera: $TrackerPath" }

# 1. Wczytanie słownika aktywnych leadów po ID TED
$leadsMap = @{}
foreach ($line in [System.IO.File]::ReadAllLines($LeadsPath, [System.Text.UTF8Encoding]::new($false))) {
  if ($line -match "^\|\s*``?(\d{5,}-\d{4})``?\s*\|\s*([^|]+)\|\s*([^|]+)\|\s*([^|]+)\|\s*([^|]+)\|") {
    $id =$matches[1].Trim()
    $leadsMap[$id] = [PSCustomObject]@{
      Id      = $id
      Termin  = $matches[2].Trim()
      Gmina   = $matches[3].Trim()
      Zam     = $matches[4].Trim()
      Zakres  = $matches[5].Trim()
      Link    = "https://ted.europa.eu/pl/notice/-/detail/$id"
    }
  }
}

# 2. Wygenerowanie spersonalizowanych wiadomości dla pozycji "Gotowe do wysyłki"
$out = @(
  "# Gotowe wiadomości outreachowe B2B — firmy EPC",
  "",
  "Wygenerowano: $(Get-Date -Format 'yyyy-MM-dd HH:mm'). Skopiuj odpowiedni blok i wyślij na LinkedIn lub e-mail.",
  ""
)

$count = 0
foreach ($line in [System.IO.File]::ReadAllLines($TrackerPath, [System.Text.UTF8Encoding]::new($false))) {
  if ($line.StartsWith("|") -and $line -notmatch "^\Vert{}\s*---" -and $line -notmatch "^\|\s*Firma EPC\b") {
    $cols = $line.Trim("\vert{}").Split("\vert{}") \vert{} ForEach-Object { $_.Trim() }
    if ($cols.Count -ge 6 -and$cols[5] -match "Gotowe") {
      $firma =$cols[0] -replace "\*\*", ""
      $spec = $cols[1]$rola = $cols[2]$ids = [regex]::Matches($cols[3], "\d{5,}-\d{4}") \vert{} ForEach-Object { $_.Value }

      $bullets = foreach ($id in$ids) {
        if ($leadsMap.ContainsKey($id)) {$l = $leadsMap[$id]
          "- ``$($l.Id)`` — $($l.Zakres) ($($l.Zam), termin: ``$($l.Termin)``) -> $($l.Link)"
        } else {
          "- ``$id`` -> https://ted.europa.eu/pl/notice/-/detail/$id"
        }
      }

      $temat = if ($spec -match "PV|BESS") {
        "Aktywne postępowania PV + BESS z TED (Q1 2027) – krótka lista dla $firma"
      } elseif ($spec -match "Sieci|110|GPZ") {
        "Otwarte przetargi sieciowe WN-110 kV i GPZ (Q1 2027) – zestawienie dla $firma"
      } else {
        "Postępowania EPC w ciepłownictwie, biometanie i ITPO – przegląd TED dla $firma"
      }

      $out += "## $($count + 1). $firma ($spec)"
      $out += "* **Kogo szukać:** $rola"
      $out += "* **Temat e-maila:** ``$temat``"
      $out += ""
      $out += '```text'
      $out += "Cześć [Imię],"
      $out += ""
      $out += "w dzisiejszym monitoringu ogłoszeń publicznych (TED) wyłapałem otwarte postępowania dokładnie w profilu $firma ($spec):"
      $out += ""
      $out += $bullets$out += ""
      $out += "Mam te postępowania spięte w lekkim radarze z filtrem po mocy, regionie i bezpośrednimi linkami do dokumentacji. Podeślę pełne zestawienie na Q1 2027, jeśli takie tematy macie teraz na radarze."
      $out += '```'
      $out += ""
      $count++
    }
  }
}

[System.IO.File]::WriteAllLines($OutPath, $out, [System.Text.UTF8Encoding]::new($false))
Write-Host "Wygenerowano gotowych wiadomości: $count -> $OutPath"