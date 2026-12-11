import test from "node:test";
import assert from "node:assert/strict";
import { toCsv } from "./csv.ts";

test("dzieli średnikami i podwaja cudzysłowy", () => {
  assert.equal(toCsv([["a;b", 'MOP "Grabin"']]), '\uFEFF"a;b";"MOP ""Grabin"""');
});

test("blokuje formuły w Excelu", () => {
  assert.equal(toCsv([["=1+1"]]), "\uFEFF\"'=1+1\"");
});