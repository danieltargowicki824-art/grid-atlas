param(
  [string]$TrackerPath = "C:\GRID-ATLAS\data\outreach-epc-tracker.md",
  [int]$MinFirms = 2
)
if (-not (Test-Path $TrackerPath)) { throw "Brak pliku trackera: $TrackerPath" }

$pipe = [char]124
$u8 = [System.Text.UTF8Encoding]::new($false)
$map = @{}

foreach ($line in [System.IO.File]::ReadAllLines($TrackerPath, $u8)) {
  if ($line.StartsWith($pipe) -and $line -notmatch "Firma EPC" -and (($line -replace "[\|\s:-]", "").Length -gt 0)) {
    $cols = foreach ($c in $line.Trim($pipe).Split($pipe)) { $c.Trim() }
    if ($cols.Count -ge 4) {
      $firm = ($cols[0] -replace "\*\*", "").Trim()
      foreach ($m in [regex]::Matches($cols[3], "\d{5,}-\d{4}")) {
        $id = $m.Value
        if (-not $map.ContainsKey($id)) { $map[$id] = [System.Collections.Generic.List[string]]::new() }
        if (-not $map[$id].Contains($firm)) { [void]$map[$id].Add($firm) }
      }
    }
  }
}

$shared = foreach ($k in $map.Keys) {
  if ($map[$k].Count -ge $MinFirms) {
    [PSCustomObject]@{
      IdTed       = $k
      LiczbaFirm  = $map[$k].Count
      Firmy       = ($map[$k] -join ", ")
    }
  }
}

Write-Host "=== WSPOLNE OGLOSZENIA TED (MIN. $MinFirms FIRM) ==="
if (-not $shared -or (@($shared).Count -eq 0)) {
  Write-Host "_Brak ogloszen TED przypisanych do co najmniej $MinFirms firm._"
} else {
  $shared | Sort-Object -Property @{Expression="LiczbaFirm";Descending=$true}, IdTed | Format-Table -AutoSize
}