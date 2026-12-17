import test from "node:test";
import assert from "node:assert/strict";
import { buildGridPredictSignal, scoreTenderForGridPredict } from "./grid-predict.ts";

test("brak podsumowań daje tryb BALANCED bez błędów", () => {
  const sig = buildGridPredictSignal([]);
  assert.equal(sig.focus, "BALANCED");
  assert.equal(sig.avgSpreadMw, 0);
});

test("wysoka amplituda i OZE dają priorytet BESS_OZE oraz wyższy wynik dla magazynu energii", () => {
  const sig = buildGridPredictSignal([
    { day: "2026-12-15", count: 96, avg: 18500, peak: 21500, peakPeriod: "18:00", min: 15000, maxWind: 4800, maxPv: 2200 },
  ]);
  assert.equal(sig.focus, "BESS_OZE");

  const bess = scoreTenderForGridPredict("Budowa bateryjnego magazynu energii BESS", "TAURON Zielona Energia", sig);
  const hv = scoreTenderForGridPredict("Budowa stacji GPZ 110/15 kV", "ENEA Operator", sig);
  assert.equal(bess.matchedBucket, "BESS_OZE");
  assert.equal(hv.matchedBucket, "HV_GRID");
  assert.ok(bess.score > hv.score);
});

test("wysoki szczyt mocy i średnia amplituda dają priorytet HV_GRID", () => {
  const sig = buildGridPredictSignal([
    { day: "2026-12-15", count: 96, avg: 20500, peak: 23500, peakPeriod: "17:30", min: 18200, maxWind: 1200, maxPv: 400 },
  ]);
  assert.equal(sig.focus, "HV_GRID");

  const hv = scoreTenderForGridPredict("Modernizacja linii kablowej 110 kV", "PGE Dystrybucja", sig);
  assert.equal(hv.matchedBucket, "HV_GRID");
  assert.equal(hv.score, 80);
});

test("scoreTenderForGridPredict obsługuje tryb BALANCED, dopasowanie mieszane oraz koszyk OTHER", () => {
  const balanced = buildGridPredictSignal([]);
  assert.equal(scoreTenderForGridPredict("Budowa farmy PV", "Gmina", balanced).score, 65);
  assert.equal(scoreTenderForGridPredict("Remont drogi gminnej", "Urząd Miasta", balanced).score, 10);
  assert.equal(scoreTenderForGridPredict("Remont drogi gminnej", "Urząd Miasta", balanced).matchedBucket, "OTHER");

  const hvSignal = buildGridPredictSignal([
    { day: "2026-12-15", count: 96, avg: 20500, peak: 23500, peakPeriod: "17:30", min: 18200, maxWind: 1200, maxPv: 400 },
  ]);
  const mixed = scoreTenderForGridPredict("Magazyn energii BESS przy GPZ 110 kV", "PSE", hvSignal);
  assert.equal(mixed.score, 85);
  assert.equal(mixed.matchedBucket, "HV_GRID");
});
test("filtrowanie ogłoszeń po koszyku BESS_OZE i HV_GRID zachowuje tylko dopasowane pozycje", () => {
  const sig = buildGridPredictSignal([
    { day: "2026-12-15", count: 96, avg: 18500, peak: 21500, peakPeriod: "18:00", min: 15000, maxWind: 4800, maxPv: 2200 },
  ]);
  const tenders = [
    { title: "Budowa magazynu energii BESS i farmy PV", buyer: "PGE Energia Odnawialna" },
    { title: "Budowa stacji GPZ 110/15 kV", buyer: "ENEA Operator" },
    { title: "Remont drogi gminnej", buyer: "Urząd Gminy" },
  ];
  const filterByBucket = (bucket) =>
    tenders.filter((t) => !bucket || scoreTenderForGridPredict(t.title, t.buyer, sig).matchedBucket === bucket);

  assert.equal(filterByBucket("").length, 3);
  assert.deepEqual(
    filterByBucket("BESS_OZE").map((t) => t.title),
    ["Budowa magazynu energii BESS i farmy PV"],
  );
  assert.deepEqual(
    filterByBucket("HV_GRID").map((t) => t.title),
    ["Budowa stacji GPZ 110/15 kV"],
  );
});
