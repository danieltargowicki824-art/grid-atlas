import test from "node:test";
import assert from "node:assert/strict";
import { classifyInvestment, isEnergy, shortTitle, types } from "./classify.ts";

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

test("rozdziela energetykę, kolej, drogi i przemysł oraz oznacza niepewne przypadki", () => {
  const rail = classifyInvestment("Modernizacja linii kolejowej i sieci trakcyjnej");
  assert.equal(rail.sector, "Kolej");
  assert.equal(rail.confidence, "wysoka");
  assert.equal(rail.needsReview, false);

  const road = classifyInvestment("Przebudowa drogi wojewódzkiej i budowa obwodnicy");
  assert.equal(road.sector, "Drogi");
  assert.equal(road.confidence, "wysoka");
  assert.equal(road.needsReview, false);

  const mixed = classifyInvestment("Budowa drogi dojazdowej do stacji elektroenergetycznej");
  assert.equal(mixed.needsReview, true);
  assert.equal(mixed.confidence, "niska");

  const unknown = classifyInvestment("Dostawa sprzętu biurowego");
  assert.equal(unknown.sector, "Inne");
  assert.equal(unknown.needsReview, true);
  assert.equal(unknown.confidence, "niska");
});

test("nie oznacza czystej drogi wojewódzkiej lub linii kolejowej z CPV 45231400 jako energetyki", () => {
  const roadWithCpv = classifyInvestment(
    "Rozbudowa drogi wojewódzkiej nr 681 wraz z budową obwodnic",
    ["45231400"],
  );
  assert.equal(roadWithCpv.sector, "Drogi");
  assert.equal(isEnergy(roadWithCpv.sector === "Energetyka" ? roadWithCpv.sector : "Rozbudowa drogi wojewódzkiej nr 681"), false);

  const railWithCpv = classifyInvestment(
    "Zaprojektowanie i wykonanie robót na linii kolejowej nr 101",
    ["45231400"],
  );
  assert.equal(railWithCpv.sector, "Kolej");
});
test("nie wrzuca węzła rozjazdów, centrów przesiadkowych i monitoringu miejskiego jako energetyki", () => {
  const bagatela = classifyInvestment(
    "Przebudowa węzła rozjazdów „Bagatela” oraz układu drogowo – torowego w Krakowie. Zarząd Dróg Miasta Krakowa",
    ["45231400"],
  );
  assert.notEqual(bagatela.sector, "Energetyka");

  const transitCenter = classifyInvestment(
    "Mobilna Metropolia - Budowa Centrów Przesiadkowych na terenie gminy Bytom",
    ["45231400"],
  );
  assert.equal(transitCenter.sector, "Drogi");
  assert.equal(transitCenter.confidence, "wysoka");

  const monitoring = "Modernizacja systemu monitoringu miejskiego w gminie";
  assert.equal(isEnergy(monitoring), false);
});