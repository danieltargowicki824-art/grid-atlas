import test from "node:test";
import assert from "node:assert/strict";
import { rmSync, mkdtempSync } from "node:fs";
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