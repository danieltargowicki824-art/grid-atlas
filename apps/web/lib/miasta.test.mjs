import test from "node:test";
import assert from "node:assert/strict";
import { guessLocation } from "./location.ts";
import { coordsFor } from "./coords.ts";

const przypadki = [
  ["Budowa linii w Zabrzu", "Zabrze", "śląskie"],
  ["Remont w Pabianicach", "Pabianice", "łódzkie"],
  ["Prace w Radomsku", "Radomsko", "łódzkie"],
  ["Sieć w Sosnowcu", "Sosnowiec", "śląskie"],
  ["Stacja w Świdnicy", "Świdnica", "dolnośląskie"],
  ["Linia w Łomży", "Łomża", "podlaskie"],
];

test("nowe miasta są rozpoznawane w odmianie i mają współrzędne", () => {
  for (const [title, miasto, woj] of przypadki) {
    const g = guessLocation(title, "");
    assert.equal(g.municipality, miasto, title);
    assert.equal(g.voivodeship, woj, title);
    assert.ok(coordsFor(miasto), `brak współrzędnych: ${miasto}`);
  }
});

test("śmieciowe tropy nadal nie trafiają na mapę", () => {
  for (const title of ["Prace na odcinku Główny", "Budowa w Klastrze Energii", "Remont w Domu Pogrzebowym"]) {
    assert.equal(coordsFor(guessLocation(title, "").municipality), undefined, title);
  }
});