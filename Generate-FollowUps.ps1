param(
  [string]$LeadsPath = "C:\GRID-ATLAS\data\leady-epc-aktywne.md",
  [string]$TrackerPath = "C:\GRID-ATLAS\data\outreach-epc-tracker.md",
  [string]$OutPath = "C:\GRID-ATLAS\data\followup-epc-gotowe.md",
  [string]$Today = (Get-Date -Format "yyyy-MM-dd")
);

if (-not (Test-Path $LeadsPath)) { throw "Brak pliku leadow: $LeadsPath" };
if (-not (Test-Path $TrackerPath)) { throw "Brak pliku trackera: $TrackerPath" };

$pipe = [char]124;
$mdash = [char]0x2014;
$s_acute = [char]0x015B;
$a_ogon = [char]0x0105;
$e_ogon = [char]0x0119;
$l_stroke = [char]0x0142;
$o_acute = [char]0x00F3;
$c_acute = [char]0x0107;
$z_dot = [char]0x017C;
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
        Zam    = $cols[3];
        Zakres = $cols[4];
      };
    };
  };
};

$out = @(
  "# Gotowe follow-upy B2B (na dzie${[char]0x0144}:$Today)",
  "",
  "Poni${z_dot}sze firmy maj${a_ogon} termin follow-upu <=$Today i nadal otwarte przetargi TED.",
  ""
);

$count = 0;
foreach ($line in [System.IO.File]::ReadAllLines($TrackerPath,$utf8NoBom)) {
  if ($line.StartsWith($pipe) -and $line -notmatch "^.\s*---" -and $line -notmatch "Firma EPC") {
    $rawCols =$line.Trim($pipe).Split($pipe);
    $cols = foreach ($c in $rawCols) {$c.Trim() };
    if ($cols.Count -ge 7 -and $cols[5] -match "Wyslano" -and $cols[6] -match "Follow-up\s+(\d{4}-\d{2}-\d{2})") {
      $dueDate =$matches[1];
      if ($dueDate -le$Today) {
        $firma =$cols[0] -replace "\*\*", "";
        $spec =$cols[1];
        $rola =$cols[2];
        $idMatches = [regex]::Matches($cols[3], "\d{5,}-\d{4}");
        $ids = foreach ($m in $idMatches) {$m.Value };

        $stillOpen = foreach ($id in$ids) {
          if ($leadsMap.ContainsKey($id)) {$l = $leadsMap[$id];
            "``$($l.Id)`` ($($l.Zakres), termin: ``$($l.Termin)``)";
          };
        };

        if ($stillOpen.Count -gt 0) {
          $listaStr =$stillOpen -join " oraz ";
          $out += "## $($count + 1). $firma ($spec) $mdash termin follow-upu:$dueDate";
          $out += "* **Rola:** $rola";
          $out += "";
          $out += '```text';
          $out += "Cze${s_acute}${c_acute} [Imi${e_ogon}],";
          $out += "";
          $out += "podbijam kr${o_acute}tko wiadomo${s_acute}${c_acute} sprzed kilku dni $mdash z wymienionych temat${o_acute}w nadal otwarte pozostaj${a_ogon}:$listaStr.";
          $out += "";
          $out += "Je${s_acute}li ofertowaniem tego zakresu zajmuje si${e_ogon} u Was inna osoba w zespole, b${e_ogon}d${e_ogon} wdzi${e_ogon}czny za kr${o_acute}tkie wskazanie kontaktu.";
          $out += '```';
          $out += "";
          $count++;
        };
      };
    };
  };
};

if ($count -eq 0) {
  $out += "_Brak zaleg${l_stroke}ych follow-up${o_acute}w na dzie${[char]0x0144} $Today._";
};

[System.IO.File]::WriteAllLines($OutPath, $out, $utf8NoBom);
Write-Host "Wygenerowano gotowych follow-upow: $count -> $OutPath";