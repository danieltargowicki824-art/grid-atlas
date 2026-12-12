import test from "node:test";
import assert from "node:assert/strict";
import { rmSync, mkdtempSync } from "node:fs";
import { DatabaseSync } from "node:sqlite";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { saveHistory, loadHistory } from "./db.ts";

const n = (id) => ({ id, date: "2026-12-11", title: "t", buyer: "b", url: "u", codes: [], deadlines: [] });

test("zapisuje historię bez duplikatów i pamięta pierwszą datę", () => {
  const dir = mkdtempSync(join(tmpdir(), "grid-"));
  const file = join(dir, "test.db");
  assert.deepEqual(saveHistory([n("1"), n("2")], "2026-12-11T10:00:00Z", file), { total: 2, since: "2026-12-11" });
  assert.deepEqual(saveHistory([n("2"), n("3")], "2026-12-14T10:00:00Z", file), { total: 3, since: "2026-12-11" });
  assert.deepEqual(loadHistory(file).map((x) => [x.id, x.seen]), [["3", "2026-12-14"], ["2", "2026-12-14"], ["1", "2026-12-11"]]);
  rmSync(dir, { recursive: true });
});

test("migruje starszą tabelę notices bez utraty danych", () => {
  const dir = mkdtempSync(join(tmpdir(), "grid-"));
  const file = join(dir, "legacy.db");
  const db = new DatabaseSync(file);
  db.exec(`CREATE TABLE notices (
    id TEXT PRIMARY KEY, date TEXT, title TEXT, buyer TEXT, url TEXT,
    codes TEXT, deadlines TEXT, first_seen TEXT, last_seen TEXT)`);
  db.prepare("INSERT INTO notices VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)").run(
    "9", "2026-12-10", "Stary wpis", "Zamawiający", "https://example.test/9", "[]", "[]", "2026-12-10T08:00:00Z", "2026-12-10T08:00:00Z"
  );
  db.close();

  saveHistory([{ ...n("10"), procedure: "PROC-10", kind: "competition", deadlineType: "tender" }], "2026-12-12T10:00:00Z", file);
  const rows = loadHistory(file);
  assert.equal(rows.length, 2);
  assert.equal(rows.find((x) => x.id === "9")?.procedure, "");
  assert.equal(rows.find((x) => x.id === "10")?.procedure, "PROC-10");
  rmSync(dir, { recursive: true });
});