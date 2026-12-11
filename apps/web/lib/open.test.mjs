import test from "node:test";
import assert from "node:assert/strict";
import { onlyOpen } from "./deadline.ts";

test("odrzuca zamknięte i bez terminu, sortuje od najpilniejszego", () => {
  const items = [
    { id: "pozniej", deadlines: ["2027-01-10"] },
    { id: "minal", deadlines: ["2026-12-01"] },
    { id: "brak", deadlines: [] },
    { id: "pilne", deadlines: ["2026-12-01", "2026-12-11+01:00"] },
  ];
  assert.deepEqual(onlyOpen(items, "2026-12-11").map((i) => i.id), ["pilne", "pozniej"]);
});