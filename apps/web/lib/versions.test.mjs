import test from "node:test";
import assert from "node:assert/strict";
import { latestVersions } from "./versions.ts";

const n = (id, date, procedure) => ({ id, date, procedure, url: "u" + id });

test("zostawia najnowszy wpis postępowania i pamięta starsze", () => {
  const result = latestVersions([n("9-2026", "2026-12-01", "A"), n("12-2026", "2026-12-08", "A"), n("5-2026", "2026-12-02", ""), n("6-2026", "2026-12-02", "")]);
  assert.deepEqual(result.map((x) => x.id), ["12-2026", "5-2026", "6-2026"]);
  assert.deepEqual(result[0].earlier, [{ id: "9-2026", url: "u9-2026" }]);
});
test("łączy wpisy postępowania mimo spacji wokół identyfikatora", () => {
  const result = latestVersions([n("1-2026", "2026-12-01", "  PROC-X  "), n("2-2026", "2026-12-05", "PROC-X")]);
  assert.equal(result.length, 1);
  assert.equal(result[0].id, "2-2026");
  assert.deepEqual(result[0].earlier, [{ id: "1-2026", url: "u1-2026" }]);
});
