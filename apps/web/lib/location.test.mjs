import fs from "node:fs";
import test from "node:test";
import assert from "node:assert/strict";
import { guessLocation } from "./location.ts";

test("wyciąga trop lokalizacji z tytułu i oznacza jako szacowany", () => {
  const g = guessLocation("Budowa wyprowadzeń SN 15 kV w Gliwicach", "TAURON Dystrybucja");
  assert.equal(g.label, "Gliwicach");
  assert.equal(g.source, "tytuł");
  assert.equal(g.estimated, true);
  assert.equal(g.verified, false);
});

test("wyciąga trop z nazwy zamawiającego gdy brak w tytule", () => {
  const g = guessLocation("Dostawa transformatora", "Gmina Malechowo");
  assert.equal(g.label, "Malechowo");
  assert.equal(g.source, "zamawiający");
  assert.equal(g.estimated, true);
  assert.equal(g.verified, false);
});

test("zwraca nieokreśloną lokalizację gdy brak tropu", () => {
  const g = guessLocation("Dostawa kabli energetycznych", "Spółka Akcyjna");
  assert.equal(g.label, "nieokreślona");
  assert.equal(g.source, "brak");
  assert.equal(g.estimated, true);
  assert.equal(g.verified, false);
});

test("przypisuje gminę i województwo dla znanych tropów oraz jawnego woj.", () => {
  const gliwice = guessLocation("Budowa stacji SN w Gliwicach", "TAURON Dystrybucja");
  assert.equal(gliwice.municipality, "Gliwice");
  assert.equal(gliwice.voivodeship, "śląskie");

  const malechowo = guessLocation("Dostawa transformatora", "Gmina Malechowo");
  assert.equal(malechowo.municipality, "Malechowo");
  assert.equal(malechowo.voivodeship, "zachodniopomorskie");

  const explicit = guessLocation("Modernizacja linii w Sławnie, woj. zachodniopomorskie", "");
  assert.equal(explicit.municipality, "Sławno");
  assert.equal(explicit.voivodeship, "zachodniopomorskie");
});

test("normalizuje odmiany nazw województw do postaci kanonicznej", () => {
  const loc = guessLocation("Rozbudowa sieci w woj. zachodniopomorskiego", "");
  assert.equal(loc.voivodeship, "zachodniopomorskie");
});

test("nazwa firmy po 'w' nie jest lokalizacją", () => {
  const g = guessLocation("Modernizacja źródła ciepła w Elbląskim Przedsiębiorstwie Energetyki Cieplnej Sp. z o. o.", "Elbląskie Przedsiębiorstwo Energetyki Cieplnej Sp. z o.o.");
  assert.equal(g.source, "brak");
  assert.equal(g.municipality, "nieokreślona");
});

test("znane miasta w odmianie dostają poprawną gminę i województwo", () => {
  const b = guessLocation("Budowa budynku w Białymstoku", "Politechnika Białostocka");
  assert.equal(b.municipality, "Białystok");
  assert.equal(b.voivodeship, "podlaskie");
  const t = guessLocation("Modernizacja linii w Toruniu", "PKP");
  assert.equal(t.municipality, "Toruń");
  assert.equal(t.voivodeship, "kujawsko-pomorskie");
});

test("nieznana miejscowość bez województwa: gmina nieokreślona zamiast zgadywania", () => {
  const g = guessLocation("Prace na dworcu w Werchracie", "PKP");
  assert.equal(g.label, "Werchracie");
  assert.equal(g.municipality, "nieokreślona");
  assert.equal(g.voivodeship, "nieokreślone");
});

test("ucina wiszący myślnik i odrzuca słowa-śmieci w tropie lokalizacji", () => {
  const hyphen = guessLocation("Dostawa instalacji w Jastrzębiu-", "Miasto Jastrzębie-Zdrój");
  assert.equal(hyphen.label, "Jastrzębiu");

  const garbage = guessLocation("Zabudowa systemu na odcinku Kraków Główny oraz w Domu Pogrzebowym", "PKP");
  assert.equal(garbage.source, "brak");
  assert.equal(garbage.label, "nieokreślona");
});
test("każda gmina z KNOWN_PLACES poza nieokreśloną ma wpis w CITY_COORDS", () => {
  const locSrc = fs.readFileSync(new URL("./location.ts", import.meta.url), "utf8");
  const coordsSrc = fs.readFileSync(new URL("./coords.ts", import.meta.url), "utf8");
  const coordKeys = new Set(
    [...coordsSrc.matchAll(/^\s*"?([^"\r\n:]+?)"?\s*:\s*\[/gm)].map((m) => m[1].trim()),
  );
  const knownMunis = [...locSrc.matchAll(/municipality:\s*"([^"]+)"/g)]
    .map((m) => m[1].trim())
    .filter((m) => m !== "nieokreślona");
  const missing = [...new Set(knownMunis)].filter((m) => !coordKeys.has(m));
  assert.deepEqual(missing, []);
});
