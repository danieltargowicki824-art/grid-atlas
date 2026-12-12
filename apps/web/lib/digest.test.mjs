import test from "node:test";
import assert from "node:assert/strict";
import { buildDigest } from "./digest.ts";
import { guessLocation } from "./location.ts";
import { matchesRegion } from "./search.ts";
import { latestVersions } from "./versions.ts";
import { deadlineLabel, isActive } from "./deadline.ts";
const h = { latestVersions, deadlineLabel, isActive, guessLocation, matchesRegion };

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

test("dołącza szacowany trop lokalizacji gdy występuje i pomija gdy brak", () => {
  const d = buildDigest(
    [
      n("4", { title: "Budowa stacji w Gliwicach", buyer: "Spółka energetyczna" }),
      n("5", { title: "Dostawa kabli", buyer: "Spółka energetyczna" }),
    ],
    new Set(["4", "5"]),
    "2026-12-12",
    h,
  );
  assert.match(d.body, /Trop lokalizacji \(szacowany, do weryfikacji\): Gliwicach \[źródło: tytuł\]/);
  assert.equal((d.body.match(/Trop lokalizacji \(szacowany, do weryfikacji\):/g) ?? []).length, 1);
});

test("filtruje powiadomienia po województwie i gminie", () => {
  const items = [
    n("10", { title: "Budowa stacji w Gliwicach", buyer: "Spółka energetyczna", url: "https://x/10" }),
    n("11", { title: "Modernizacja sieci w Szczecinie", buyer: "Spółka energetyczna", url: "https://x/11" }),
  ];
  const byVoivodeship = buildDigest(items, new Set(["10", "11"]), "2026-12-12", h, { voivodeship: "slaskie" });
  assert.equal(byVoivodeship.count, 1);
  assert.match(byVoivodeship.body, /https:\/\/x\/10/);
  assert.doesNotMatch(byVoivodeship.body, /https:\/\/x\/11/);

  const byMunicipality = buildDigest(items, new Set(["10", "11"]), "2026-12-12", h, { municipality: "szczecin" });
  assert.equal(byMunicipality.count, 1);
  assert.match(byMunicipality.body, /https:\/\/x\/11/);
  assert.doesNotMatch(byMunicipality.body, /https:\/\/x\/10/);
});