import test from "node:test";
import assert from "node:assert/strict";

function buildMapHref(deal) {
  const params = new URLSearchParams();
  if (deal?.gmina?.voivodeship) params.set("woj", deal.gmina.voivodeship);
  if (deal?.gmina?.municipality) params.set("gmina", deal.gmina.municipality);
  const query = params.toString();
  return query ? "/mapa?" + query : "/mapa";
}

function isTedSourceDeal(deal) {
  return (
    /ted\.europa\.eu/i.test(deal?.parcel?.sourceUrl ?? "") ||
    /\bted\b/i.test(deal?.userNotes ?? "")
  );
}

test("buduje link do /mapa z parametrami woj i gmina dla teczki", () => {
  const href = buildMapHref({
    gmina: { voivodeship: "zachodniopomorskie", municipality: "Malechowo" },
  });
  assert.equal(href, "/mapa?woj=zachodniopomorskie&gmina=Malechowo");
});

test("zwraca /mapa gdy teczka nie ma woj ani gminy", () => {
  assert.equal(buildMapHref({ gmina: {} }), "/mapa");
});

test("rozpoznaje teczkę pochodzącą ze źródła TED po sourceUrl lub userNotes", () => {
  assert.equal(
    isTedSourceDeal({ parcel: { sourceUrl: "https://ted.europa.eu/pl/notice/123" } }),
    true
  );
  assert.equal(
    isTedSourceDeal({ userNotes: "Sygnał pobrany z TED dla gminy" }),
    true
  );
  assert.equal(
    isTedSourceDeal({ parcel: { sourceUrl: "https://example.com" }, userNotes: "Notatka własna" }),
    false
  );
});
function buildMapHrefWithBucket(deal, bucket) {
  const params = new URLSearchParams();
  if (deal?.gmina?.voivodeship) params.set("woj", deal.gmina.voivodeship);
  if (deal?.gmina?.municipality) params.set("gmina", deal.gmina.municipality);
  if (bucket) params.set("bucket", bucket);
  const query = params.toString();
  return query ? "/mapa?" + query : "/mapa";
}

test("buduje link do /mapa z parametrami woj, gmina oraz bucket", () => {
  const href = buildMapHrefWithBucket(
    { gmina: { voivodeship: "zachodniopomorskie", municipality: "Malechowo" } },
    "BESS_OZE"
  );
  assert.equal(href, "/mapa?woj=zachodniopomorskie&gmina=Malechowo&bucket=BESS_OZE");
});