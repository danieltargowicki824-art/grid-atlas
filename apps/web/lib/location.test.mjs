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
  assert.equal(explicit.municipality, "Sławnie");
  assert.equal(explicit.voivodeship, "zachodniopomorskie");
});

test("normalizuje odmiany nazw województw do postaci kanonicznej", () => {
  const loc = guessLocation("Rozbudowa sieci w woj. zachodniopomorskiego", "");
  assert.equal(loc.voivodeship, "zachodniopomorskie");
});
