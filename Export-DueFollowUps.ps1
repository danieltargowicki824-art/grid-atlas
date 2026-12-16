param(
  [string]$AsOfDate = (Get-Date -Format "yyyy-MM-dd"),
  [string]$TrackerPath = "C:\GRID-ATLAS\data\outreach-epc-tracker.md",
  [string]$OutPath = "C:\GRID-ATLAS\data\followup-epc-dzisiaj.md"
)
if (-not (Test-Path $TrackerPath)) { throw "Brak pliku trackera: $TrackerPath" }

$pipe = [char]124
$u8 = [System.Text.UTF8Encoding]::new($false)
$dueList = @()

foreach ($line in [System.IO.File]::ReadAllLines($TrackerPath, $u8)) {
  if ($line.StartsWith($pipe) -and $line -notmatch "^.\s*---" -and $line -notmatch "Firma EPC") {
    $cols = foreach ($c in $line.Trim($pipe).Split($pipe)) { $c.Trim() }
    if ($cols.Count -ge 7) {
      $status = $cols[5]
      $nextStep = $cols[6]
      $notReplied = ($status -notmatch "Odpowiedziano") -and ($status -notmatch "Follow-up")
      $dateMatch = [regex]::Match($nextStep, "\d{4}-\d{2}-\d{2}")
      $isDue = $false
      if ($dateMatch.Success -and $dateMatch.Value -le $AsOfDate) {
        $isDue = $true
      } elseif ($nextStep -match "Fala \d+" -and $AsOfDate -ge "2026-12-21") {
        $isDue = $true
      }

      if ($notReplied -and $isDue) {
        $dueList += [PSCustomObject]@{
          Firma  = ($cols[0] -replace "\*\*", "").Trim()
          Spec   = $cols[1]
          IdTed  = ($cols[3] -replace [char]96, "").Trim()
          Termin = $nextStep
        }
      }
    }
  }
}

$md = [System.Collections.Generic.List[string]]::new()
$md.Add("# Kolejka follow-upow EPC (stan na $AsOfDate)")
$md.Add("")
if ($dueList.Count -eq 0) {
  $md.Add("_Brak firm kwalifikujacych sie do follow-upu na dzien $AsOfDate._")
} else {
  $md.Add("Liczba firm do przypomnienia: **$($dueList.Count)**")
  $md.Add("")
  foreach ($item in $dueList) {
    $md.Add("- **$($item.Firma)** ($($item.Spec)) | TED: ``$($item.IdTed)`` | Plan: $($item.Termin)")
  }
  $md.Add("")
  $joinedNames = ($dueList | ForEach-Object { $_.Firma }) -join ", "
  $md.Add("Gotowa lista do odznaczenia:")
  $md.Add('```powershell')
  $md.Add("powershell -NoProfile -ExecutionPolicy Bypass -File `"C:\GRID-ATLAS\Mark-FollowUpBatchSent.ps1`" -Companies `"$joinedNames`"")
  $md.Add('```')
}

[System.IO.File]::WriteAllLines($OutPath, $md, $u8)
Write-Host "Zapisano kolejke follow-upow ($($dueList.Count) firm) -> $OutPath"