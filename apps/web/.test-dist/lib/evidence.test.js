"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const strict_1 = __importDefault(require("node:assert/strict"));
const node_test_1 = require("node:test");
const evidence_1 = require("./evidence");
const registryCache_1 = require("./registryCache");
function makeDeal(overrides = {}) {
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
            ],
        },
        milestones: [],
        ...overrides,
    };
}
(0, node_test_1.describe)("lib/evidence", () => {
    (0, node_test_1.it)("builds DealEvidenceCard with gmina scores, completeness ratio, and UTC stamp", () => {
        const checkedAt = "2026-12-28T14:04:00.000Z";
        const card = (0, evidence_1.buildDealEvidenceCard)(makeDeal(), checkedAt);
        strict_1.default.equal(card.dealId, "deal-test-01");
        strict_1.default.equal(card.checkedAt, checkedAt);
        strict_1.default.match(card.completenessLabel, /^\d+\/\d+$/);
        strict_1.default.ok(card.confirmedFacts.some((f) => f.includes("1/2")));
        strict_1.default.ok(card.modeledSignals.some((s) => s.includes("82/100")));
        strict_1.default.ok(card.modeledSignals.some((s) => s.includes("64/100")));
        strict_1.default.ok(card.missingEvidence.some((m) => m.includes("UTC")));
        strict_1.default.ok(card.missingEvidence.some((m) => m.includes("OSD/PSE")));
        strict_1.default.ok(card.missingEvidence.some((m) => m.includes("GUS/BDL")));
    });
    (0, node_test_1.it)("serializes JSON package and neutralizes CSV formula prefixes", () => {
        const card = (0, evidence_1.buildDealEvidenceCard)(makeDeal(), "2026-12-28T14:04:00.000Z");
        const parsed = JSON.parse((0, evidence_1.serializeDealEvidenceJson)([card]));
        strict_1.default.equal(parsed.count, 1);
        strict_1.default.equal(parsed.items.length, 1);
        strict_1.default.equal(parsed.items[0].dealId, "deal-test-01");
        const csv = (0, evidence_1.serializeDealEvidenceCsv)([card]);
        strict_1.default.ok(csv.includes('"\'=HYPERLINK'));
        strict_1.default.ok(!csv.includes("\n=HYPERLINK;"));
    });
    (0, node_test_1.it)("uses registryCache for verified vs stale vs missing_source without zero fallback", () => {
        const nowIso = "2026-12-28T14:04:00.000Z";
        const store = (0, registryCache_1.createRegistryCacheStore)([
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
        const card = (0, evidence_1.buildDealEvidenceCard)(makeDeal(), nowIso, store);
        strict_1.default.ok(card.confirmedFacts.some((f) => f.includes("MPZP/WZ (cache)") && f.includes("MPZP przemysłowy/OZE")));
        strict_1.default.ok(card.missingEvidence.some((m) => m.includes("OSD/PSE") && m.includes("przeterminowany (nie zero)")));
        strict_1.default.ok(card.missingEvidence.some((m) => m.includes("GUS/BDL") && m.includes("brak w źródle (nie zero)")));
    });
    (0, node_test_1.it)("falls back to gmina teryt for GUS/BDL and parcel-less MPZP/WZ lookups", () => {
        const nowIso = "2026-12-28T14:04:00.000Z";
        const store = (0, registryCache_1.createRegistryCacheStore)([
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
            },
        });
        const card = (0, evidence_1.buildDealEvidenceCard)(dealWithoutParcelMatch, nowIso, store);
        strict_1.default.ok(card.confirmedFacts.some((f) => f.includes("GUS/BDL (cache)") && f.includes("2.1%")));
        strict_1.default.ok(card.confirmedFacts.some((f) => f.includes("MPZP/WZ (cache)") && f.includes("gminy")));
        strict_1.default.ok(card.missingEvidence.some((m) => m.includes("OSD/PSE") && m.includes("brak w źródle (nie zero)")));
    });
    (0, node_test_1.it)("serializes, hydrates, filters invalid snapshot entries, and upserts immutably", () => {
        const initial = (0, registryCache_1.createRegistryCacheStore)([
            {
                source: "OSD/PSE",
                teryt: "146501",
                cadastralId: "146501_1.0001.1/1",
                summary: "Przyłącze 110 kV weryfikowane",
                checkedAt: "2026-12-28T12:00:00.000Z",
                ttlMs: registryCache_1.REGISTRY_DEFAULT_TTL_MS["OSD/PSE"],
            },
        ]);
        const snapshot = (0, registryCache_1.serializeRegistryCacheSnapshot)(initial, "2026-12-28T12:05:00.000Z");
        const corrupted = {
            ...snapshot,
            entries: [
                ...snapshot.entries,
                { source: "INVALID", teryt: "", summary: "bad", checkedAt: "x", ttlMs: -1 },
            ],
        };
        const hydrated = (0, registryCache_1.hydrateRegistryCacheStore)(corrupted);
        strict_1.default.equal(hydrated.size, 1);
        const updated = (0, registryCache_1.upsertRegistryCacheEntry)(hydrated, {
            source: "GUS/BDL",
            teryt: "146501",
            cadastralId: null,
            summary: "Ludność potwierdzona",
            checkedAt: "2026-12-28T13:00:00.000Z",
            ttlMs: registryCache_1.REGISTRY_DEFAULT_TTL_MS["GUS/BDL"],
        });
        strict_1.default.equal(hydrated.size, 1);
        strict_1.default.equal(updated.size, 2);
    });
    (0, node_test_1.it)("populates lookupObservations for verified, stale, and missing entries", () => {
        const nowIso = new Date().toISOString();
        let store = new Map();
        store = (0, registryCache_1.upsertRegistryCacheEntry)(store, {
            source: "MPZP/WZ",
            teryt: "3203084",
            cadastralId: "DZ-01",
            summary: "Plan OK",
            checkedAt: nowIso,
            ttlMs: registryCache_1.REGISTRY_DEFAULT_TTL_MS["MPZP/WZ"],
        });
        store = (0, registryCache_1.upsertRegistryCacheEntry)(store, {
            source: "OSD/PSE",
            teryt: "3203084",
            cadastralId: "DZ-01",
            summary: "Dane starsze",
            checkedAt: "2024-01-01T00:00:00.000Z",
            ttlMs: registryCache_1.REGISTRY_DEFAULT_TTL_MS["OSD/PSE"],
        });
        const card = (0, evidence_1.buildDealEvidenceCard)({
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
        }, nowIso, store);
        console.log("DEBUG_LOOKUP_OBS:", JSON.stringify(card.lookupObservations));
        strict_1.default.ok(card.lookupObservations, "lookupObservations should be present");
        strict_1.default.equal(card.lookupObservations["MPZP/WZ"]?.status, "wartosc_raportowana");
        strict_1.default.equal(card.lookupObservations["MPZP/WZ"]?.value, null);
        strict_1.default.equal(card.lookupObservations["OSD/PSE"]?.status, "estymacja");
        strict_1.default.equal(card.lookupObservations["OSD/PSE"]?.value, null);
        strict_1.default.equal(card.lookupObservations["GUS/BDL"]?.status, "brak_danych");
        strict_1.default.equal(card.lookupObservations["GUS/BDL"]?.value, null);
        strict_1.default.equal(card.lookupObservations["GUS/BDL"]?.unit, "brak");
    });
});
