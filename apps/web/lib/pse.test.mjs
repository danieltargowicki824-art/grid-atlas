import test from "node:test";
import assert from "node:assert/strict";
import { rmSync, mkdtempSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { parseRows, saveRows, loadRows, summarize, lastDays } from "./pse.ts";

// Wiersze w kształcie prawdziwej odpowiedzi PSE (his-wlk-cal), wartości z 2026-12-10
const data = { value: [
  { demand: 19157.44, wi: 1475.063, pv: 0, dtime_utc: "2026-12-09 23:15:00", period: "00:00 - 00:15", business_date: "2026-12-10", publication_ts_utc: "2026-12-11 01:52:12.426" },
  { demand: 18995.28, wi: 1586.616, pv: 120.5, dtime_utc: "2026-12-09 23:30:00", period: "00:15 - 00:30", business_date: "2026-12-10", publication_ts_utc: "2026-12-11 01:52:12.426" },
  { demand: 18801.389, wi: 1629.803, pv: null, dtime_utc: "2026-12-09 23:45:00", period: "00:30 - 00:45", business_date: "2026-12-10", publication_ts_utc: "2026-12-11 01:52:12.426" },
  { demand: 1, dtime_utc: null, business_date: "2026-12-10" },
] };

test("czyta wiersze PSE i pomija wadliwe", () => {
  const rows = parseRows(data);
  assert.equal(rows.length, 3);
  assert.deepEqual([rows[0].demand, rows[0].wind, rows[2].pv], [19157.44, 1475.063, null]);
  assert.deepEqual(parseRows({}), []);
});

test("zapisuje bez duplikatów i liczy podsumowanie dnia", () => {
  const dir = mkdtempSync(join(tmpdir(), "grid-"));
  const file = join(dir, "t.db");
  saveRows(parseRows(data), "2026-12-11T10:00:00Z", file);
  saveRows(parseRows(data), "2026-12-11T11:00:00Z", file);
  const rows = loadRows(["2026-12-10"], file);
  assert.equal(rows.length, 3);
  const [day] = summarize(rows);
  assert.equal(day.peak, 19157.44);
  assert.equal(day.peakPeriod, "00:00 - 00:15");
  assert.equal(Math.round(day.min), 18801);
  assert.equal(Math.round(day.maxWind), 1630);
  assert.equal(day.maxPv, 120.5);
  rmSync(dir, { recursive: true });
});

test("podsumowanie pomija dni bez zapotrzebowania i puste dane", () => {
  assert.deepEqual(summarize([]), []);
  assert.deepEqual(
    summarize([{ time: "2026-12-10 00:00:00", day: "2026-12-10", period: "00:00 - 00:15", demand: null, wind: 500, pv: null, published: "" }]),
    [],
  );
});

test("lista ostatnich dni", () => {
  assert.deepEqual(lastDays("2026-12-11", 3), ["2026-12-10", "2026-12-09", "2026-12-08"]);
});