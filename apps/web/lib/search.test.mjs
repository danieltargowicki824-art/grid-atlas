import test from "node:test";
import assert from "node:assert/strict";
import { matches } from "./search.ts";

const text = "Montaż instalacji OZE w Gliwicach, Łódź i Kraków";

test("ignoruje wielkość liter i polskie znaki", () => {
  assert.ok(matches(text, [], "montaz LODZ krakow", ""));
});

test("wymaga wszystkich słów", () => {
  assert.equal(matches(text, [], "gliwice gdansk", ""), false);
});

test("szuka też po nazwie rodzaju", () => {
  assert.ok(matches(text, ["Fotowoltaika"], "fotowoltaika", ""));
});

test("filtruje po rodzaju", () => {
  assert.ok(matches(text, ["Fotowoltaika"], "", "Fotowoltaika"));
  assert.equal(matches(text, ["Fotowoltaika"], "", "Linie energetyczne"), false);
});
test("odmiany: Gliwice i Gliwicach znajdują to samo", () => {
  assert.ok(matches(text, [], "Gliwice", ""));
  assert.ok(matches("Budowa w Gliwicach", [], "Gliwicach", ""));
  assert.ok(matches("Instalacje w Gliwice", [], "Gliwicach", ""));
  assert.equal(matches(text, [], "Gdansk", ""), false);
});

test("stem normalizuje polskie znaki także przy bezpośrednim wywołaniu", async () => {
  const { stem } = await import("./search.ts");
  assert.equal(stem("Łódzkie"), "lodzk");
  assert.equal(stem("Łódź"), "lodz");
});

test("filtruje po województwie i gminie niezależnie od wielkości liter i znaków", async () => {
  const { matchesRegion } = await import("./search.ts");
  const loc = { voivodeship: "zachodniopomorskie", municipality: "Sławno" };

  assert.equal(matchesRegion(loc, { voivodeship: "Zachodniopomorskie" }), true);
  assert.equal(matchesRegion(loc, { municipality: "slawno" }), true);
  assert.equal(matchesRegion(loc, { voivodeship: "śląskie" }), false);
  assert.equal(matchesRegion(loc, { voivodeship: "wszystkie", municipality: "wszystkie" }), true);
});
