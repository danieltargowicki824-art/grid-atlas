import test from "node:test";
import assert from "node:assert/strict";
import { buildDigest } from "./digest.ts";
import { latestVersions } from "./versions.ts";
import { deadlineLabel, isActive } from "./deadline.ts";
const h = { latestVersions, deadlineLabel, isActive };

const n = (id, extra = {}) => ({ id, date: "2026-12-10", title: "Sieć " + id, buyer: "Gmina", url: "https://x/" + id, codes: [], deadlines: ["2026-12-30"], ...extra });

test("brak nowych: krótka wiadomość", () => {
  const d = buildDigest([n("1")], new Set(), "2026-12-12", h);
  assert.equal(d.count, 0);
  assert.match(d.subject, /brak nowych/);
});

test("nowe ogłoszenia trafiają do wiadomości z linkiem i terminem", () => {
  const d = buildDigest([n("1"), n("2")], new Set(["2"]), "2026-12-12", h);
  assert.equal(d.count, 1);
  assert.match(d.subject, /\(1\)/);
  assert.match(d.body, /https:\/\/x\/2/);
  assert.match(d.body, /Termin ofert/);
  assert.doesNotMatch(d.body, /https:\/\/x\/1/);
});

test("zakończone dostaje oznaczenie", () => {
  const d = buildDigest([n("3", { deadlines: ["2026-12-01"] })], new Set(["3"]), "2026-12-12", h);
  assert.match(d.body, /\[zakończone\]/);
});