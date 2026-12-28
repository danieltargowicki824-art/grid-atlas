import assert from "node:assert/strict";
import test from "node:test";
import {
  assertNoZeroForMissing,
  createMissingObservation,
  isValidTerytCode,
  normalizeMetricObservation,
  resolveHorizon,
  type MetricObservation,
} from "./energy-contract.js";

test("resolveHorizon computes rolling 5-year window from anchor year", () => {
  const window2026 = resolveHorizon(new Date("2026-12-28T17:27:00Z"));
  assert.deepEqual(window2026, {
    anchorYear: 2026,
    forecastStartYear: 2027,
    forecastEndYear: 2031,
  });
});

test("assertNoZeroForMissing rejects non-null values on brak_danych", () => {
  const missingNull: MetricObservation = {
    value: null,
    unit: "brak",
    source: "GUS_BDL",
    observedAt: "2026",
    geo: { level: "teryt_gmina", code: "3203084" },
    status: "brak_danych",
  };
  assert.doesNotThrow(() => assertNoZeroForMissing(missingNull));

  const zeroMasked: MetricObservation = {
    ...missingNull,
    value: 0,
  };
  assert.throws(() => assertNoZeroForMissing(zeroMasked));
});

test("isValidTerytCode enforces hierarchy lengths and rejects placeholders", () => {
  assert.equal(isValidTerytCode("teryt_wojewodztwo", "32"), true);
  assert.equal(isValidTerytCode("teryt_powiat", "3203"), true);
  assert.equal(isValidTerytCode("teryt_gmina", "3203084"), true);
  assert.equal(isValidTerytCode("obszar_dzialka", "DZ-01"), true);

  assert.equal(isValidTerytCode("teryt_wojewodztwo", "320"), false);
  assert.equal(isValidTerytCode("teryt_gmina", "0000"), false);
  assert.equal(isValidTerytCode("obszar_dzialka", "  "), false);
});

test("normalizeMetricObservation enforces null on brak_danych and validates TERYT", () => {
  const missing = normalizeMetricObservation({
    value: undefined,
    unit: "MWh",
    source: "GUS_BDL",
    observedAt: "2026",
    geo: { level: "teryt_gmina", code: "3203084" },
    status: "brak_danych",
  });
  assert.equal(missing.value, null);
  assert.equal(missing.unit, "brak");

  assert.throws(() =>
    normalizeMetricObservation({
      value: 0,
      unit: "MWh",
      source: "GUS_BDL",
      observedAt: "2026",
      geo: { level: "teryt_gmina", code: "3203084" },
      status: "brak_danych",
    }),
  );

  assert.throws(() =>
    normalizeMetricObservation({
      value: 12,
      unit: "MW",
      source: "PSE",
      observedAt: "2026",
      geo: { level: "teryt_gmina", code: "0000" },
      status: "pomiar",
    }),
  );
});

test("createMissingObservation builds canonical brak_danych record and rejects invalid geo", () => {
  const obs = createMissingObservation("PSE", "2026-12-28", {
    level: "teryt_gmina",
    code: "3203084",
    label: "Polanów",
  });
  assert.equal(obs.status, "brak_danych");
  assert.equal(obs.value, null);
  assert.equal(obs.unit, "brak");
  assert.equal(obs.geo.code, "3203084");

  assert.throws(() =>
    createMissingObservation("PSE", "2026-12-28", {
      level: "teryt_gmina",
      code: "0000",
    }),
  );
});
