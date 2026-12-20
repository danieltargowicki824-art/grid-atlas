import test from "node:test";
import assert from "node:assert/strict";
import { pickValue } from "./ted.ts";

test("brak pol wartosci -> undefined (nie zero, nie zgadujemy)", () => {
  assert.equal(pickValue({}), undefined);
  assert.equal(pickValue({ "estimated-value-lot": [] }), undefined);
  assert.equal(pickValue({ "total-value": 0 }), undefined);
});
test("wartosc postepowania ma pierwszenstwo", () => {
  const v = pickValue({ "estimated-value-proc": ["1500000.5"], "estimated-value-cur-proc": ["PLN"], "total-value": 9 });
  assert.deepEqual(v, { amount: 1500000.5, currency: "PLN", basis: "proc" });
});
test("czesci: suma wartosci w jednej walucie", () => {
  const v = pickValue({ "estimated-value-lot": [100, 250], "estimated-value-cur-lot": ["PLN", "PLN"] });
  assert.deepEqual(v, { amount: 350, currency: "PLN", basis: "lot" });
});
test("czesci w roznych walutach nie sa sumowane", () => {
  const v = pickValue({ "estimated-value-lot": [100, 250], "estimated-value-cur-lot": ["PLN", "EUR"] });
  assert.equal(v, undefined);
});
test("total-value jako wartosc laczna (liczba, nie tablica)", () => {
  const v = pickValue({ "total-value": 23691143.29, "total-value-cur": ["PLN"] });
  assert.deepEqual(v, { amount: 23691143.29, currency: "PLN", basis: "total" });
});
test("brak waluty -> '?', nie zakladamy PLN", () => {
  assert.equal(pickValue({ "total-value": 500 }).currency, "?");
});
test("smieci w polu sa ignorowane", () => {
  assert.equal(pickValue({ "estimated-value-proc": ["abc", null, -5] }), undefined);
});
