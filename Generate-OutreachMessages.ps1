param(
  [string]$LeadsPath = "C:\GRID-ATLAS\data\leady-epc-aktywne.md",
  [string]$TrackerPath = "C:\GRID-ATLAS\data\outreach-epc-tracker.md",
  [string]$OutPath = "C:\GRID-ATLAS\data\wiadomosci-epc-gotowe.md"
);

if (-not (Test-Path $LeadsPath)) { throw "Brak pliku leadow: $LeadsPath" };
if (-not (Test-Path $TrackerPath)) { throw "Brak pliku trackera: $TrackerPath" };

$pipe = [char]124;
$mdash = [char]0x2014;
$ndash = [char]0x2013;
$s_acute = [char]0x015B;
$a_ogon = [char]0x0105;
$e_ogon = [char]0x0119;
$l_stroke = [char]0x0142;
$o_acute = [char]0x00F3;
$c_acute = [char]0x0107;
$n_acute = [char]0x0144;
$utf8NoBom = [System.Text.UTF8Encoding]::new($false);

$leadsMap = @{};
foreach ($line in [System.IO.File]::ReadAllLines($LeadsPath, $utf8NoBom)) {
  if ($line.StartsWith($pipe) -and $line -match "(\d{5,}-\d{4})") {
    $rawCols = $line.Trim($pipe).Split($pipe);
    $cols = foreach ($c in $rawCols) { $c.Trim() };
    if ($cols.Count -ge 5) {
      $id = ($cols[0] -replace '`', '').Trim();
      $leadsMap[$id] = [PSCustomObject]@{
        Id     = $id;
        Termin = $cols[1];
        Gmina  = $cols[2];
        Zam    = $cols[3];
        Zakres = $cols[4];
        Link   = "https://ted.europa.eu/pl/notice/-/detail/$id";
      };
    };
  };
};

$out = @(
  "# Gotowe wiadomo${s_acute}ci outreachowe B2B$mdash firmy EPC",
  "",
  "Wygenerowano: $(Get-Date -Format 'yyyy-MM-dd HH:mm'). Skopiuj odpowiedni blok i wy${s_acute}lij na LinkedIn lub e-mail.",
  ""
);

$count = 0;
foreach ($line in [System.IO.File]::ReadAllLines($TrackerPath,$utf8NoBom)) {
  if ($line.StartsWith($pipe) -and $line -notmatch "^.\s*---" -and $line -notmatch "Firma EPC") {
    $rawCols =$line.Trim($pipe).Split($pipe);
    $cols = foreach ($c in $rawCols) {$c.Trim() };
    if ($cols.Count -ge 6 -and$cols[5] -match "Gotowe") {
      $firma =$cols[0] -replace "\*\*", "";
      $spec =$cols[1];
      $rola =$cols[2];
      $matches = [regex]::Matches($cols[3], "\d{5,}-\d{4}");
      $ids = foreach ($m in $matches) {$m.Value };

      $bullets = foreach ($id in$ids) {
        if ($leadsMap.ContainsKey($id)) {$l = $leadsMap[$id];
          "- ``$($l.Id)`` $mdash $($l.Zakres) ($($l.Zam), termin: ``$($l.Termin)``) -> $($l.Link)";
        } else {
          "- ``$id`` -> https://ted.europa.eu/pl/notice/-/detail/$id";
        };
      };

      $temat = if ($spec -match "PV" -or $spec -match "BESS") {
        "Aktywne post${e_ogon}powania PV + BESS z TED (Q1 2027)$ndash kr${o_acute}tka lista dla$firma";
      } elseif ($spec -match "Sieci" -or $spec -match "110" -or $spec -match "GPZ") {
        "Otwarte przetargi sieciowe WN-110 kV i GPZ (Q1 2027) $ndash zestawienie dla$firma";
      } else {
        "Post${e_ogon}powania EPC w ciep${l_stroke}ownictwie, biometanie i ITPO$ndash przegl${a_ogon}d TED dla$firma";
      };

      $out += "## $($count + 1). $firma ($spec)";
      $out += "* **Kogo szuka${c_acute}:**$rola";
      $out += "* **Temat e-maila:** ``$temat``";
      $out += "";
      $out += '```text';
      $out += "Cze${s_acute}${c_acute} [Imi${e_ogon}],";
      $out += "";
      $out += "w dzisiejszym monitoringu og${l_stroke}osze${n_acute} publicznych (TED) wy${l_stroke}apa${l_stroke}em otwarte post${e_ogon}powania dok${l_stroke}adnie w profilu $firma ($spec):";
      $out += "";
      foreach ($b in $bullets) {$out += $b };$out += "";
      $out += "Mam te post${e_ogon}powania spi${e_ogon}te w lekkim radarze z filtrem po mocy, regionie i bezpo${s_acute}rednimi linkami do dokumentacji. Pode${s_acute}l${e_ogon} pe${l_stroke}ne zestawienie na Q1 2027, je${s_acute}li takie tematy macie teraz na radarze.";
      $out += '```';
      $out += "";
      $count++;
    };
  };
};

[System.IO.File]::WriteAllLines($OutPath, $out, $utf8NoBom);
Write-Host "Wygenerowano gotowych wiadomosci: $count -> $OutPath";