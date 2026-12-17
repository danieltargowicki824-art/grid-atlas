import test from "node:test";
import assert from "node:assert/strict";
import { buildMapHref, detectDealSource, matchesAllSourcesQuery } from "./projekty-sources.ts";

test("buduje link do /mapa z parametrami woj, gmina oraz bucket dla technologii OZE/BESS", () => {
  assert.equal(
    buildMapHref({
      tech: "bess",
      gmina: { voivodeship: "zachodniopomorskie", municipality: "Malechowo" },
    }),
    "/mapa?woj=zachodniopomorskie&gmina=Malechowo&bucket=BESS_OZE"
  );
  assert.equal(
    buildMapHref({ tech: "pv", gmina: {} }),
    "/mapa?bucket=BESS_OZE"
  );
  assert.equal(buildMapHref({ gmina: {} }), "/mapa");
});

test("rozpoznaje różne źródła bez ograniczania się wyłącznie do TED", () => {
  assert.equal(detectDealSource({ parcel: { sourceUrl: "https://ted.europa.eu/pl/notice/1" } }), "TED");
  assert.equal(detectDealSource({ parcel: { sourceUrl: "https://ezamowienia.gov.pl/bzp/123" } }), "BZP");
  assert.equal(detectDealSource({ parcel: { sourceUrl: "https://bip.malechowo.pl/ogloszenie-1" } }), "BIP");
  assert.equal(detectDealSource({ parcel: { sourceUrl: "https://rejestr.example.org/wpis/9" } }), "rejestr.example.org");
  assert.equal(detectDealSource({ userNotes: "Wpis ręczny z lokalnego rejestru" }), "Inne źródło");
});

test("wyszukuje po wszelkich polach w tym źródłach, notatkach i gminie", () => {
  const deal = {
    title: "Budowa sieci wodociągowej",
    userNotes: "Sprawdzić decyzję środowiskową w BIP",
    parcel: { sourceUrl: "https://bip.malechowo.pl/decyzja-7" },
    gmina: { voivodeship: "zachodniopomorskie", municipality: "Malechowo" },
  };
  assert.equal(matchesAllSourcesQuery(deal, "malechowo"), true);
  assert.equal(matchesAllSourcesQuery(deal, "środowiskową"), true);
  assert.equal(matchesAllSourcesQuery(deal, "bip"), true);
  assert.equal(matchesAllSourcesQuery(deal, "nieistniejace-haslo"), false);
});