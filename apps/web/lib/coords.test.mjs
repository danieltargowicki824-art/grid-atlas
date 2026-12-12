import test from "node:test";
import assert from "node:assert/strict";
import { CITY_COORDS, coordsFor } from "./coords.ts";

test("każde miasto leży w granicach Polski (z zapasem)", () => {
  for (const [name, [lat, lon]] of Object.entries(CITY_COORDS)) {
    assert.ok(lat > 49 && lat < 55, `${name}: szerokość ${lat}`);
    assert.ok(lon > 14 && lon < 24.5, `${name}: długość ${lon}`);
  }
});

test("nieznane miejsce nie ma współrzędnych", () => {
  assert.equal(coordsFor("Werchrat"), undefined);
  assert.equal(coordsFor("nieokreślona"), undefined);
  assert.ok(coordsFor("Toruń"));
});