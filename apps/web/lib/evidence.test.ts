import assert from "node:assert/strict";
import { describe, it } from "node:test";
import {
  buildDealEvidenceCard,
  serializeDealEvidenceCsv,
  serializeDealEvidenceJson,
} from "./evidence";
import { toCsv } from "./csv";
import type { InvestmentDeal } from "./origination";
import {
  createRegistryCacheStore,
  hydrateRegistryCacheStore,
  REGISTRY_DEFAULT_TTL_MS,
  serializeRegistryCacheSnapshot,
  upsertRegistryCacheEntry,
} from "./registryCache";

function makeDeal(overrides: Partial<InvestmentDeal> = {}): InvestmentDeal {
  return {
    id: "deal-test-01",
    title: "=HYPERLINK(\"https://example.test\")",
    stage: "parcel_screening",
    tech: "bess",
    updatedAt: "2026-12-13",
    userNotes: "+cmd|'/C calc'!A0",
    gmina: {
      teryt: "146501",
      voivodeship: "mazowieckie",
      municipality: "Warszawa",
      demandTrendScore: 82,
      gridPressureScore: 64,
    },
    parcel: {
      cadastralId: "146501_1.0001.1/1",
      teryt: "146501",
      areaHa: 2.5,
      siteChecks: [
          { id: "chk-1", kind: "other", label: "MPZP", status: "completed" },
          { id: "chk-2", kind: "access_grid_walk", label: "PSE", status: "in_progress" },
        ] as InvestmentDeal["parcel"]["siteChecks"],
    },
    milestones: [],
    ...overrides,
  } as InvestmentDeal;
}

describe("lib/evidence", () => {
  it("builds DealEvidenceCard with gmina scores, completeness ratio, and UTC stamp", () => {
    const checkedAt = "2026-12-28T14:04:00.000Z";
    const card = buildDealEvidenceCard(makeDeal(), checkedAt);

    assert.equal(card.dealId, "deal-test-01");
    assert.equal(card.checkedAt, checkedAt);
    assert.match(card.completenessLabel, /^\d+\/\d+$/);
    assert.ok(card.confirmedFacts.some((f) => f.includes("1/2")));
    assert.ok(card.modeledSignals.some((s) => s.includes("82/100")));
    assert.ok(card.modeledSignals.some((s) => s.includes("64/100")));
    assert.ok(card.missingEvidence.some((m) => m.includes("UTC")));
    assert.ok(card.missingEvidence.some((m) => m.includes("OSD/PSE")));
    assert.ok(card.missingEvidence.some((m) => m.includes("GUS/BDL")));
  });

  it("serializes JSON package and neutralizes CSV formula prefixes", () => {
    const card = buildDealEvidenceCard(makeDeal(), "2026-12-28T14:04:00.000Z");

    const parsed = JSON.parse(serializeDealEvidenceJson([card]));
    assert.equal(parsed.count, 1);
    assert.equal(parsed.items.length, 1);
    assert.equal(parsed.items[0].dealId, "deal-test-01");

    const csv = serializeDealEvidenceCsv([card]);
    assert.ok(csv.includes('"\'=HYPERLINK'));
    assert.ok(!csv.includes("\n=HYPERLINK;"));
  });

  it("uses registryCache for verified vs stale vs missing_source without zero fallback", () => {
    const nowIso = "2026-12-28T14:04:00.000Z";
    const store = createRegistryCacheStore([
      {
        source: "MPZP/WZ",
        teryt: "146501",
        cadastralId: "146501_1.0001.1/1",
        summary: "MPZP przemysłowy/OZE",
        checkedAt: "2026-12-28T12:00:00.000Z",
        ttlMs: 24 * 60 * 60 * 1000,
      },
      {
        source: "OSD/PSE",
        teryt: "146501",
        cadastralId: "146501_1.0001.1/1",
        summary: "Rezerwa 15 MW",
        checkedAt: "2026-12-20T12:00:00.000Z",
        ttlMs: 24 * 60 * 60 * 1000,
      },
    ]);

    const card = buildDealEvidenceCard(makeDeal(), nowIso, store);
    assert.ok(card.confirmedFacts.some((f) => f.includes("MPZP/WZ (cache)") && f.includes("MPZP przemysłowy/OZE")));
    assert.ok(card.missingEvidence.some((m) => m.includes("OSD/PSE") && m.includes("przeterminowany (nie zero)")));
    assert.ok(card.missingEvidence.some((m) => m.includes("GUS/BDL") && m.includes("brak w źródle (nie zero)")));
  });

  it("falls back to gmina teryt for GUS/BDL and parcel-less MPZP/WZ lookups", () => {
    const nowIso = "2026-12-28T14:04:00.000Z";
    const store = createRegistryCacheStore([
      {
        source: "GUS/BDL",
        teryt: "146501",
        summary: "Bezrobocie 2.1%, dynamika zatrudnienia dodatnia",
        checkedAt: "2026-12-28T10:00:00.000Z",
        ttlMs: 7 * 24 * 60 * 60 * 1000,
      },
      {
        source: "MPZP/WZ",
        teryt: "146501",
        cadastralId: null,
        summary: "Studium / MPZP na poziomie gminy",
        checkedAt: "2026-12-28T13:00:00.000Z",
        ttlMs: 24 * 60 * 60 * 1000,
      },
    ]);

    const baseDeal = makeDeal();
    const dealWithoutParcelMatch = makeDeal({
      parcel: {
        ...baseDeal.parcel,
        cadastralId: "146501_9.9999.9/9",
        teryt: "146501",
        areaHa: 2.5,
        siteChecks: [
          { id: "chk-1", kind: "other", label: "MPZP", status: "completed" },
          { id: "chk-2", kind: "access_grid_walk", label: "PSE", status: "in_progress" },
        ],
      } as InvestmentDeal["parcel"],
    });

    const card = buildDealEvidenceCard(dealWithoutParcelMatch, nowIso, store);
    assert.ok(card.confirmedFacts.some((f) => f.includes("GUS/BDL (cache)") && f.includes("2.1%")));
    assert.ok(card.confirmedFacts.some((f) => f.includes("MPZP/WZ (cache)") && f.includes("gminy")));
    assert.ok(card.missingEvidence.some((m) => m.includes("OSD/PSE") && m.includes("brak w źródle (nie zero)")));
  });

  it("serializes, hydrates, filters invalid snapshot entries, and upserts immutably", () => {
    const initial = createRegistryCacheStore([
      {
        source: "OSD/PSE",
        teryt: "146501",
        cadastralId: "146501_1.0001.1/1",
        summary: "Przyłącze 110 kV weryfikowane",
        checkedAt: "2026-12-28T12:00:00.000Z",
        ttlMs: REGISTRY_DEFAULT_TTL_MS["OSD/PSE"],
      },
    ]);

    const snapshot = serializeRegistryCacheSnapshot(initial, "2026-12-28T12:05:00.000Z");
    const corrupted = {
      ...snapshot,
      entries: [
        ...snapshot.entries,
        { source: "INVALID", teryt: "", summary: "bad", checkedAt: "x", ttlMs: -1 },
      ],
    };

    const hydrated = hydrateRegistryCacheStore(corrupted);
    assert.equal(hydrated.size, 1);

    const updated = upsertRegistryCacheEntry(hydrated, {
      source: "GUS/BDL",
      teryt: "146501",
      cadastralId: null,
      summary: "Ludność potwierdzona",
      checkedAt: "2026-12-28T13:00:00.000Z",
      ttlMs: REGISTRY_DEFAULT_TTL_MS["GUS/BDL"],
    });

    assert.equal(hydrated.size, 1);
    assert.equal(updated.size, 2);
  });

  it("populates lookupObservations for verified, stale, and missing entries", () => {
    const nowIso = new Date().toISOString();
    let store = new Map<string, any>();
    store = upsertRegistryCacheEntry(store, {
      source: "MPZP/WZ",
      teryt: "3203084",
      cadastralId: "DZ-01",
      summary: "Plan OK",
      checkedAt: nowIso,
      ttlMs: REGISTRY_DEFAULT_TTL_MS["MPZP/WZ"],
    });
    store = upsertRegistryCacheEntry(store, {
      source: "OSD/PSE",
      teryt: "3203084",
      cadastralId: "DZ-01",
      summary: "Dane starsze",
      checkedAt: "2024-01-01T00:00:00.000Z",
      ttlMs: REGISTRY_DEFAULT_TTL_MS["OSD/PSE"],
    });

    const card = buildDealEvidenceCard(
      {
        id: "deal-obs-1",
        stage: "screening",
        tech: "PV",
        gmina: { teryt: "3203084", demandTrendScore: 60, gridPressureScore: 50 },
        parcel: {
          voivodeship: "zachodniopomorskie",
          teryt: "3203084",
          cadastralId: "DZ-01",
          areaHa: 4.5,
          siteChecks: [],
        },
      } as any,
      nowIso,
      store as any,
    ) as any;
assert.ok(card.lookupObservations, "lookupObservations should be present");
    assert.equal(card.lookupObservations["MPZP/WZ"]?.status, "wartosc_raportowana");
    assert.equal(card.lookupObservations["MPZP/WZ"]?.value, null);
    assert.equal(card.lookupObservations["OSD/PSE"]?.status, "estymacja");
    assert.equal(card.lookupObservations["OSD/PSE"]?.value, null);
    assert.equal(card.lookupObservations["GUS/BDL"]?.status, "brak_danych");
    assert.equal(card.lookupObservations["GUS/BDL"]?.value, null);
    assert.equal(card.lookupObservations["GUS/BDL"]?.unit, "brak");
  });
  it("preserves lookupObservations in JSON and CSV exports", () => {
    const nowIso = "2026-12-28T16:50:00.000Z";
    let store = new Map<string, any>();
    store = upsertRegistryCacheEntry(store, {
      source: "MPZP/WZ",
      teryt: "3203084",
      cadastralId: "DZ-01",
      summary: "Plan OK",
      checkedAt: nowIso,
      ttlMs: REGISTRY_DEFAULT_TTL_MS["MPZP/WZ"],
    });
    const card = buildDealEvidenceCard(
      {
        id: "deal-exp-1",
        stage: "screening",
        tech: "PV",
        gmina: { teryt: "3203084", demandTrendScore: 60, gridPressureScore: 50 },
        parcel: {
          voivodeship: "zachodniopomorskie",
          teryt: "3203084",
          cadastralId: "DZ-01",
          areaHa: 4.5,
          siteChecks: [],
        },
      } as any,
      nowIso,
      store as any,
    );
    const parsed = JSON.parse(serializeDealEvidenceJson([card]));
    assert.equal(parsed.items[0].lookupObservations["MPZP/WZ"].status, "wartosc_raportowana");
    assert.equal(parsed.items[0].lookupObservations["GUS/BDL"].status, "brak_danych");
    assert.equal(parsed.items[0].lookupObservations["GUS/BDL"].value, null);
    assert.equal(parsed.items[0].lookupObservations["GUS/BDL"].unit, "brak");
    const csv = serializeDealEvidenceCsv([card]);
    assert.ok(csv.includes("lookupStatuses"));
    assert.ok(csv.includes("MPZP/WZ=wartosc_raportowana"));
    assert.ok(csv.includes("GUS/BDL=brak_danych"));
    const injectedCard = { ...card, lookupObservations: { ...card.lookupObservations, "=CMD": { status: "brak_danych", value: null, unit: "brak" } } } as any;
    const injectedCsv = serializeDealEvidenceCsv([injectedCard]);
    assert.ok(!/;s*=CMD/.test(injectedCsv), "lookupStatuses must neutralize leading =");
  });
  it("keeps GUS/BDL scoped to gmina teryt while OSD/PSE falls back to estimation after TTL", () => {
    const checkedAt = "2026-12-28T18:00:00.000Z";
    let store = new Map<string, any>();
    store = upsertRegistryCacheEntry(store, {
      source: "GUS/BDL",
      teryt: "3203084",
      cadastralId: null,
      summary: "Gmina BDL verified",
      checkedAt: "2026-12-28T17:59:00.000Z",
      ttlMs: REGISTRY_DEFAULT_TTL_MS["GUS/BDL"],
    });
    store = upsertRegistryCacheEntry(store, {
      source: "OSD/PSE",
      teryt: "3203084",
      cadastralId: "DZ-01",
      summary: "Expired grid check",
      checkedAt: "2020-01-01T00:00:00.000Z",
      ttlMs: 1000,
    });
    const card = buildDealEvidenceCard(
      {
        id: "deal-scope-1",
        stage: "screening",
        tech: "PV",
        gmina: { teryt: "3203084", demandTrendScore: 60, gridPressureScore: 50 },
        parcel: {
          voivodeship: "zachodniopomorskie",
          teryt: "3203084",
          cadastralId: "DZ-01",
          areaHa: 4.5,
          siteChecks: [],
        },
      } as any,
      checkedAt,
      store as any,
    );
    assert.equal(card.lookupObservations?.["GUS/BDL"]?.status, "wartosc_raportowana");
    assert.equal(card.lookupObservations?.["OSD/PSE"]?.status, "estymacja");
    assert.equal(card.lookupObservations?.["OSD/PSE"]?.value, null);
    assert.equal(card.lookupObservations?.["MPZP/WZ"]?.status, "brak_danych");
    assert.equal(card.lookupObservations?.["MPZP/WZ"]?.value, null);
    assert.equal(card.lookupObservations?.["MPZP/WZ"]?.unit, "brak");
  });

  it("enforces 24-column semicolon CSV contract without triple quotes or zero masking", () => {
    const header = Array.from({ length: 23 }, (_, i) => `Col${i + 1}`).concat("lookupStatuses");
    const row = Array.from({ length: 23 }, (_, i) => (i === 22 ? "" : `val${i + 1}`)).concat(
      "OSD/PSE=brak_danych|LOC=inferred|REVIEW=tak"
    );
    const csv = toCsv([header, row]);
    assert.ok(!csv.includes('"""'), "CSV must not contain triple quotes");
    const lines = csv.replace(/^\uFEFF/, "").trim().split(/\r?\n/);
    assert.equal(lines.length, 2);
    const hCols = lines[0].split(";");
    const rCols = lines[1].split(";");
    assert.equal(hCols.length, 24);
    assert.equal(rCols.length, 24);
    const unquote = (v: string) => (v.startsWith('"') && v.endsWith('"') ? v.slice(1, -1).replace(/""/g, '"') : v);
    assert.equal(unquote(hCols[23]), "lookupStatuses");
    assert.equal(unquote(rCols[22]), "");
    assert.match(unquote(rCols[23]), /^OSD\/PSE=[^|]+\|LOC=[^|]+\|REVIEW=(tak|nie)$/);
  });
});
