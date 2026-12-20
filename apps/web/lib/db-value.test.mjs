import test from "node:test";
import assert from "node:assert/strict";
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { DatabaseSync } from "node:sqlite";
import { saveHistory, loadHistory } from "./db.ts";

const base = { date: "2026-12-20", title: "t", buyer: "b", url: "u", codes: [], deadlines: [] };
const withTmp = (fn) => {
  const dir = mkdtempSync(join(tmpdir(), "ga-val-"));
  try { fn(join(dir, "t.db")); } finally { rmSync(dir, { recursive: true, force: true }); }
};

test("wartosc zapisuje sie i wraca, brak wartosci = undefined", () => withTmp((f) => {
  saveHistory([
    { ...base, id: "A", value: { amount: 1234.5, currency: "PLN", basis: "proc" } },
    { ...base, id: "B" },
  ], "2026-12-20T10:00:00Z", f);
  const rows = Object.fromEntries(loadHistory(f).map((r) => [r.id, r]));
  assert.deepEqual(rows.A.value, { amount: 1234.5, currency: "PLN", basis: "proc" });
  assert.equal(rows.B.value, undefined);
}));

test("ponowny zapis bez wartosci nie kasuje znanej wartosci", () => withTmp((f) => {
  saveHistory([{ ...base, id: "A", value: { amount: 10, currency: "PLN", basis: "total" } }], "2026-12-20T10:00:00Z", f);
  saveHistory([{ ...base, id: "A" }], "2026-12-21T10:00:00Z", f);
  assert.equal(loadHistory(f)[0].value?.amount, 10);
}));

test("stara baza bez kolumn wartosci jest migrowana, dane zostaja", () => withTmp((f) => {
  const db = new DatabaseSync(f);
  db.exec(`CREATE TABLE notices (id TEXT PRIMARY KEY, date TEXT, title TEXT, buyer TEXT, url TEXT, codes TEXT, deadlines TEXT, first_seen TEXT, last_seen TEXT)`);
  db.prepare("INSERT INTO notices VALUES ('OLD','2026-01-01','stary','b','u','[]','[]','2026-01-01','2026-01-01')").run();
  db.close();
  saveHistory([{ ...base, id: "NEW", value: { amount: 5, currency: "EUR", basis: "lot" } }], "2026-12-20T10:00:00Z", f);
  const rows = Object.fromEntries(loadHistory(f).map((r) => [r.id, r]));
  assert.equal(rows.OLD.title, "stary");
  assert.equal(rows.OLD.value, undefined);
  assert.equal(rows.NEW.value.currency, "EUR");
}));
