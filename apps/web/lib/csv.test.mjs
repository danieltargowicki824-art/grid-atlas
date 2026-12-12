import test from "node:test";
import assert from "node:assert/strict";
import { toCsv } from "./csv.ts";
import { guessLocation } from "./location.ts";

test("dzieli średnikami i podwaja cudzysłowy", () => {
  const out = toCsv([["Tytuł", "Opis"], ['Stacja "A"', "Linia 1"]]);
  assert.equal(out, '\uFEFF"Tytuł";"Opis"\r\n"Stacja ""A""";"Linia 1"');
});

test("blokuje formuły w Excelu", () => {
  const out = toCsv([["=SUM(A1:A2)", "+CMD()", "-1", "@X"]]);
  assert.equal(out, `\uFEFF"'=SUM(A1:A2)";"'+CMD()";"'-1";"'@X"`);
});

test("dołącza kolumny szacowanego tropu lokalizacji i źródła", () => {
  const loc = guessLocation("Rozbudowa sieci w Gliwicach", "Spółka energetyczna");
  const csv = toCsv([
    ["Trop lokalizacji (szacowany, do weryfikacji)", "Źródło tropu lokalizacji"],
    [loc.label, loc.source],
  ]);
  assert.match(csv, /"Trop lokalizacji \(szacowany, do weryfikacji\)";"Źródło tropu lokalizacji"/);
  assert.match(csv, /"Gliwicach";"tytuł"/);
});
test("blokuje formuły poprzedzone spacjami i bezpiecznie obsługuje puste wartości", () => {
  const out = toCsv([["  =1+1", "   +cmd", null, undefined]]);
  assert.equal(out, `\uFEFF"'  =1+1";"'   +cmd";"";""`);
});

test("obsługuje kolumny województwa i gminy z guessLocation w CSV", () => {
  const loc = guessLocation("Modernizacja linii w Sławnie, woj. zachodniopomorskie", "");
  const csv = toCsv([
    ["Województwo", "Gmina"],
    [loc.voivodeship, loc.municipality],
  ]);
  assert.match(csv, /"zachodniopomorskie";"Sławno"/);
});
