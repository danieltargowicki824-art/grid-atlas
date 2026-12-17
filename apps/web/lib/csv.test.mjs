import test from "node:test";
import assert from "node:assert/strict";
import { toCsv } from "./csv.ts";
import { guessLocation } from "./location.ts";
import { buildGridPredictSignal, scoreTenderForGridPredict } from "./grid-predict.ts";

test("dzieli średnikami i podwaja cudzysłowy", () => {
  const out = toCsv([["Tytuł", "Opis"], ['Stacja "A"', "Linia 1"]]);
  assert.equal(out, '\uFEFF"Tytuł";"Opis"\r\n"Stacja ""A""";"Linia 1"');
});

test("blokuje formuły w Excelu", () => {
  const out = toCsv([["=SUM(A1:A2)", "+CMD()", "-1", "@X"]]);
  assert.equal(out, `\uFEFF"'=SUM(A1:A2)";"'+CMD()";"'-1";"'@X"`);
});

test("dołącza kolumny szacowanego tropu lokalizacji i źródła", () => {
  const loc = guessLocation("Rozbudowa sieci w Gliwicach", "Spółka energetyczna");
  const csv = toCsv([
    ["Trop lokalizacji (szacowany, do weryfikacji)", "Źródło tropu lokalizacji"],
    [loc.label, loc.source],
  ]);
  assert.match(csv, /"Trop lokalizacji \(szacowany, do weryfikacji\)";"Źródło tropu lokalizacji"/);
  assert.match(csv, /"Gliwicach";"tytuł"/);
});
test("blokuje formuły poprzedzone spacjami i bezpiecznie obsługuje puste wartości", () => {
  const out = toCsv([["  =1+1", "   +cmd", null, undefined]]);
  assert.equal(out, `\uFEFF"'  =1+1";"'   +cmd";"";""`);
});

test("obsługuje kolumny województwa i gminy z guessLocation w CSV", () => {
  const loc = guessLocation("Modernizacja linii w Sławnie, woj. zachodniopomorskie", "");
  const csv = toCsv([
    ["Województwo", "Gmina"],
    [loc.voivodeship, loc.municipality],
  ]);
  assert.match(csv, /"zachodniopomorskie";"Sławno"/);
});

test("csv po filtrze bucket BESS_OZE i HV_GRID zawiera tylko dopasowane pozycje", () => {
  const sig = buildGridPredictSignal([
    { day: "2026-12-15", count: 96, avg: 18500, peak: 21500, peakPeriod: "18:00", min: 15000, maxWind: 4800, maxPv: 2200 },
  ]);
  const tenders = [
    { title: "Budowa magazynu energii BESS", buyer: "PGE Energia Odnawialna" },
    { title: "Budowa stacji GPZ 110/15 kV", buyer: "ENEA Operator" },
    { title: "Remont chodnika", buyer: "Urząd Gminy" },
  ];

  const bessRows = tenders
    .filter((t) => scoreTenderForGridPredict(t.title, t.buyer, sig).matchedBucket === "BESS_OZE")
    .map((t) => [t.title, t.buyer]);
  const bessCsv = toCsv([["Tytuł", "Zamawiający"], ...bessRows]);

  assert.match(bessCsv, /"Budowa magazynu energii BESS"/);
  assert.doesNotMatch(bessCsv, /GPZ 110\/15 kV/);
  assert.doesNotMatch(bessCsv, /Remont chodnika/);

  const hvSignal = buildGridPredictSignal([
    { day: "2026-12-15", count: 96, avg: 20500, peak: 23500, peakPeriod: "17:30", min: 18200, maxWind: 1200, maxPv: 400 },
  ]);
  const hvRows = tenders
    .filter((t) => scoreTenderForGridPredict(t.title, t.buyer, hvSignal).matchedBucket === "HV_GRID")
    .map((t) => [t.title, t.buyer]);
  const hvCsv = toCsv([["Tytuł", "Zamawiający"], ...hvRows]);

  assert.match(hvCsv, /"Budowa stacji GPZ 110\/15 kV"/);
  assert.doesNotMatch(hvCsv, /Budowa magazynu energii BESS/);
  assert.doesNotMatch(hvCsv, /Remont chodnika/);
});