import test from "node:test";
import assert from "node:assert/strict";
import { rmSync, mkdtempSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { saveHistory, unreadIds, markAllRead } from "./db.ts";

const n = (id) => ({ id, date: "2026-12-11", title: "t", buyer: "b", url: "u", codes: [], deadlines: [] });

test("nieprzeczytane to tylko to, co doszło po ostatnim przeczytaniu", () => {
  const dir = mkdtempSync(join(tmpdir(), "grid-"));
  const file = join(dir, "t.db");
  saveHistory([n("1")], "2026-12-11T10:00:00.000Z", file);
  assert.equal(unreadIds(file).size, 0);
  saveHistory([n("1"), n("2")], "2026-12-14T10:00:00.000Z", file);
  assert.deepEqual([...unreadIds(file)], ["2"]);
  markAllRead("2026-12-14T11:00:00.000Z", file);
  assert.equal(unreadIds(file).size, 0);
  saveHistory([n("3")], "2026-12-15T10:00:00.000Z", file);
  assert.deepEqual([...unreadIds(file)], ["3"]);
  rmSync(dir, { recursive: true });
});