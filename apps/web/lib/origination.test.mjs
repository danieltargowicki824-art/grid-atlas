import test from "node:test";
import assert from "node:assert/strict";
import {
  normalizeGeoKey,
  filterDealsByTechAndStage,
  getPendingMilestones,
  getPendingSiteChecks,
  getBlockedPillars,
} from "./origination.ts";

function makeSampleDeal(overrides = {}) {
  return {
    id: "deal-1",
    title: "BESS 50 MW — okolice GPZ Północ",
    tech: "bess",
    stage: "grid_filing",
    gmina: {
      teryt: "3213042",
      municipality: "Malechowo",
      voivodeship: "zachodniopomorskie",
      demandTrendScore: 74,
      gridPressureScore: 68,
      largeLoadSignals: ["Strefa przemysłowa", "Rozbudowa stacji"],
      recentTenderCount: 6,
      updatedAt: "2026-12-13",
    },
    parcel: {
      id: "parcel-1",
      municipality: "Malechowo",
      voivodeship: "zachodniopomorskie",
      cadastralId: "321304_2.0001.12",
      areaHa: 2.4,
      transactionMode: "lease",
      ownerKind: "private",
      techFit: { pv: "verify", wind: "blocked", bess: "met" },
      siteChecks: [
        {
          id: "sc-1",
          kind: "soil_geotech",
          label: "Wstępne próby gleby i odwierty geotechniczne",
          status: "planned",
        },
        {
          id: "sc-2",
          kind: "water_table",
          label: "Rozpoznanie poziomu wód gruntowych",
          status: "completed",
          performedAt: "2026-12-08",
        },
      ],
      fact: {
        source: "Ogłoszenie dzierżawy",
        observedAt: "2026-12-10",
        confidence: "raw_signal",
      },
    },
    grid: {
      id: "grid-1",
      substationName: "GPZ Sławno / okolice",
      operator: "OSD",
      direction: "bidirectional",
      queueRisk: "verify",
      milestones: [
        { id: "m1", label: "Umowa przedwstępna dzierżawy z warunkiem przyłączenia", completed: true },
        { id: "m2", label: "Wniosek o określenie warunków przyłączenia", completed: false, dueDate: "2027-01-20" },
      ],
      fact: {
        source: "Mapa mocy przyłączeniowych OSD",
        observedAt: "2026-12-01",
        confidence: "verified",
      },
    },
    offtake: {
      id: "offtake-1",
      tech: "bess",
      curtailmentRisk: "verify",
      options: [
        {
          channel: "capacity_market",
          label: "Rynek mocy / arbitraż dobowy",
          counterpartiesNearby: [],
          summary: "Wymaga weryfikacji aukcji i spreadów cenowych.",
        },
      ],
      fact: {
        source: "Analiza profilu cenowego PSE",
        observedAt: "2026-12-12",
        confidence: "estimated",
      },
    },
    pillars: {
      land: { status: "met", summary: "Dzierżawa 2,4 ha", facts: [] },
      permitting: { status: "verify", summary: "Do sprawdzenia w MPZP/WZ", facts: [] },
      grid: { status: "verify", summary: "Wniosek w przygotowaniu", facts: [] },
      offtake: { status: "verify", summary: "Warianty sprzedaży do porównania", facts: [] },
    },
    userNotes: "Sprawdzić dostęp do drogi dojazdowej przed złożeniem wniosku.",
    updatedAt: "2026-12-13",
    ...overrides,
  };
}

test("normalizeGeoKey preferuje TERYT, a bez niego używa województwa i gminy", () => {
  assert.equal(normalizeGeoKey("Malechowo", "zachodniopomorskie", "3213042"), "teryt:3213042");
  assert.equal(normalizeGeoKey("  Malechowo ", " Zachodniopomorskie "), "zachodniopomorskie|malechowo");
});

test("filterDealsByTechAndStage filtruje po technologii, etapie i frazie", () => {
  const d1 = makeSampleDeal({ id: "1", tech: "bess", stage: "grid_filing" });
  const d2 = makeSampleDeal({
    id: "2",
    title: "PV + cPPA zakład przetwórstwa",
    tech: "pv",
    stage: "offtake_structuring",
    gmina: { ...d1.gmina, municipality: "Koszalin", largeLoadSignals: ["Zakład przemysłowy"] },
  });

  const onlyPv = filterDealsByTechAndStage([d1, d2], { tech: "pv" });
  assert.equal(onlyPv.length, 1);
  assert.equal(onlyPv[0].id, "2");

  const byQuery = filterDealsByTechAndStage([d1, d2], { query: "przetwórstwa" });
  assert.equal(byQuery.length, 1);
  assert.equal(byQuery[0].id, "2");
});

test("getPendingMilestones, getPendingSiteChecks oraz getBlockedPillars zwracają otwarte pozycje i blokady", () => {
  const deal = makeSampleDeal({
    pillars: {
      land: { status: "met", summary: "OK", facts: [] },
      permitting: { status: "blocked", summary: "Strefa wykluczenia", facts: [] },
      grid: { status: "verify", summary: "W toku", facts: [] },
      offtake: { status: "met", summary: "OK", facts: [] },
    },
  });

  const pendingMilestones = getPendingMilestones(deal);
  assert.equal(pendingMilestones.length, 1);
  assert.equal(pendingMilestones[0].id, "m2");

  const pendingChecks = getPendingSiteChecks(deal);
  assert.equal(pendingChecks.length, 1);
  assert.equal(pendingChecks[0].id, "sc-1");

  const blocked = getBlockedPillars(deal);
  assert.deepEqual(blocked, ["permitting"]);
});