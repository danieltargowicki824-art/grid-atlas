import test from "node:test";
import assert from "node:assert/strict";
import { deadlineLabel, isActive } from "./deadline.ts";

test("liczy dni do terminu", () => {
  assert.equal(deadlineLabel(["2026-12-21+01:00"], "2026-12-11"), "Termin ofert: 2026-12-21 (zostało dni: 10)");
  assert.equal(deadlineLabel(["2026-12-11+01:00"], "2026-12-11"), "Termin ofert: 2026-12-11 (dziś)");
});

test("wybiera najbliższy otwarty termin", () => {
  assert.equal(
    deadlineLabel(["2026-12-30", "2026-12-01", "2026-12-14"], "2026-12-11"),
    "Termin ofert: 2026-12-14 (zostało dni: 3, różne terminy dla części)",
  );
});

test("pokazuje miniony i brakujący termin", () => {
  assert.equal(deadlineLabel(["2026-12-01"], "2026-12-11"), "Termin ofert minął: 2026-12-01");
  assert.equal(deadlineLabel([], "2026-12-11"), "Termin ofert: brak w danych");
});
test("ogłoszenie o wyniku nie ma terminu ofert", () => {
  assert.equal(deadlineLabel([], "2026-12-11", "can-standard"), "Ogłoszenie o wyniku: postępowanie zakończone");
  assert.equal(deadlineLabel([], "2026-12-11", "cn-standard"), "Termin ofert: brak w danych");
});

test("w toku: bez wyników i bez minionych terminów", () => {
  assert.equal(isActive({ deadlines: ["2026-12-20"] }, "2026-12-11"), true);
  assert.equal(isActive({ deadlines: [] }, "2026-12-11"), true);
  assert.equal(isActive({ deadlines: ["2026-12-01"] }, "2026-12-11"), false);
  assert.equal(isActive({ deadlines: [], kind: "can-standard" }, "2026-12-11"), false);
});

test("termin wniosków i zakończenie umowy", () => {
  assert.equal(deadlineLabel(["2026-12-09T11:00:00+01:00"], "2026-12-12", "cn-standard", "wnioski"), "Termin wniosków minął: 2026-12-09");
  assert.equal(deadlineLabel(["2026-12-20"], "2026-12-12", "cn-standard", "wnioski"), "Termin wniosków: 2026-12-20 (zostało dni: 8)");
  assert.equal(deadlineLabel([], "2026-12-12", "compl"), "Ogłoszenie o zakończeniu realizacji umowy");
  assert.equal(isActive({ deadlines: [], kind: "compl" }, "2026-12-12"), false);
});

test("ignoruje puste daty w deadlines", () => {
  assert.equal(deadlineLabel(["", "   "], "2026-12-12"), "Termin ofert: brak w danych");
  assert.equal(isActive({ deadlines: ["", ""] }, "2026-12-12"), true);
});
