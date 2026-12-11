import test from "node:test";
import assert from "node:assert/strict";
import { isEnergy, shortTitle, types } from "./classify.ts";

test("skraca tytuł z TED i zachowuje myślniki w środku", () => {
  assert.equal(shortTitle("Polska – Roboty budowlane – Odcinek Kraków – Podłęże"), "Odcinek Kraków – Podłęże");
  assert.equal(shortTitle("Zwykły tytuł"), "Zwykły tytuł");
});

test("rozpoznaje energetykę", () => {
  assert.ok(isEnergy("Budowa wyprowadzeń SN 15 kV z GPZ Krągola"));
  assert.ok(isEnergy("Instalacja z produkcją biometanu"));
  assert.ok(isEnergy("Montaż instalacji OZE w Gliwicach"));
});

test("system kolejowy trafia do sprawdzenia", () => {
  assert.equal(isEnergy("Polska – Roboty budowlane – Zabudowa systemu ERTMS/ETCS na liniach kolejowych"), false);
});

test("nazywa rodzaj na podstawie kodów CPV", () => {
  assert.deepEqual(types(["45231400", "45000000"]), ["Linie energetyczne"]);
  assert.deepEqual(types(["09331200", "09332000"]), ["Fotowoltaika"]);
  assert.deepEqual(types([]), []);
});