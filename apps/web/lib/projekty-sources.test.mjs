import test from "node:test";
import assert from "node:assert/strict";

function buildMapHref(deal) {
  const params = new URLSearchParams();
  if (deal?.gmina?.voivodeship) params.set("woj", deal.gmina.voivodeship);
  if (deal?.gmina?.municipality) params.set("gmina", deal.gmina.municipality);
  const query = params.toString();
  return query ? "/mapa?" + query : "/mapa";
}

function detectDealSource(deal) {
  const url = String(deal?.parcel?.sourceUrl ?? "").toLowerCase();
  const notes = String(deal?.userNotes ?? "").toLowerCase();
  const title = String(deal?.title ?? "").toLowerCase();
  const combined = "${url} ${notes} ${title}";

  if (url.includes("ted.europa.eu") || /\bted\b/.test(combined)) return "TED";
  if (url.includes("ezamowienia.gov.pl") || url.includes("bzp") || /\bbzp\b/.test(combined)) return "BZP";
  if (url.includes("bip") || /\bbip\b/.test(combined)) return "BIP";
  if (deal?.parcel?.sourceUrl) return new URL(deal.parcel.sourceUrl).hostname;
  return "Inne źródło";
}

function matchesAllSourcesQuery(deal, query) {
  const q = String(query ?? "").trim().toLowerCase();
  if (!q) return true;
  const hay = [
    deal?.title,
    deal?.userNotes,
    deal?.parcel?.sourceUrl,
    deal?.gmina?.voivodeship,
    deal?.gmina?.municipality,
    detectDealSource(deal),
  ]
    .filter(Boolean)
    .join(" ")
    .toLowerCase();
  return hay.includes(q);
}

test("buduje link do /mapa z parametrami woj i gmina oraz obsługuje brak danych", () => {
  assert.equal(
    buildMapHref({ gmina: { voivodeship: "zachodniopomorskie", municipality: "Malechowo" } }),
    "/mapa?woj=zachodniopomorskie&gmina=Malechowo"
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