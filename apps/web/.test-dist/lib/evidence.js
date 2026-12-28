"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.DEFAULT_EVIDENCE = exports.VOIV_EVIDENCE = void 0;
exports.buildEvidenceCard = buildEvidenceCard;
exports.buildDealEvidenceCard = buildDealEvidenceCard;
exports.serializeDealEvidenceJson = serializeDealEvidenceJson;
exports.serializeDealEvidenceCsv = serializeDealEvidenceCsv;
const energy_contract_1 = require("./energy-contract");
exports.VOIV_EVIDENCE = {
    mazowieckie: [
        {
            title: "Krajowy Plan Rozwoju Sieci (KPDSE) — PSE",
            publisher: "PSE",
            publishedAt: "2024–2033",
            kind: "official_doc",
            url: "https://www.pse.pl/plan-rozwoju-sieci-przesylowej",
            summary: "Kierunki rozbudowy sieci 220/400 kV i bilansowania mocy w aglomeracji warszawskiej."
        },
        {
            title: "Aukcje rynku mocy — wyniki URE",
            publisher: "URE",
            publishedAt: "2025",
            kind: "official_doc",
            url: "https://www.ure.gov.pl/pl/energia-elektryczna/rynek-mocy",
            summary: "Oficjalne wyniki kontraktacji mocy (w tym magazynów energii BESS)."
        },
        {
            title: "Agregacja cen RDN (spread) — widok /pse",
            publisher: "GRID-ATLAS",
            publishedAt: "2026-12",
            kind: "api_feed",
            summary: "Bieżące wyliczenie spreadu na podstawie danych z endpointu /pse."
        }
    ]
};
exports.DEFAULT_EVIDENCE = [
    {
        title: "Plan rozwoju sieci przesyłowej — PSE",
        publisher: "PSE",
        publishedAt: "2024–2033",
        kind: "official_doc",
        url: "https://www.pse.pl/plan-rozwoju-sieci-przesylowej",
        summary: "Oficjalne dokumenty planistyczne PSE. Wymagają weryfikacji lokalnej w OSD."
    },
    {
        title: "Wyliczenie modelowe GRID-ATLAS",
        publisher: "GRID-ATLAS",
        publishedAt: "2026-12",
        kind: "model_calc",
        summary: "Wstępny scoring lokalizacji — przed inwestycją zweryfikuj warunki przyłączenia u OSD."
    }
];
const coords_1 = require("./coords");
const location_1 = require("./location");
const ALL_EVIDENCE_SLOTS = [
    "Ogłoszenie / zamawiający",
    "Wartość z podstawą (proc/lot/total)",
    "Lokalizacja potwierdzona",
    "Status umowy / etap postępowania",
    "Kontekst rynku i ograniczeń (GUS/MPZP/PSE)",
];
function buildEvidenceCard(notice, checkedAt = new Date().toISOString()) {
    const title = (notice.title ?? "").trim() || "Brak tytułu w źródle";
    const buyer = (notice.buyer ?? "").trim() || "Brak zamawiającego w źródle";
    const codes = Array.isArray(notice.codes) ? notice.codes.filter(Boolean) : [];
    const loc = (0, location_1.guessLocation)(title, buyer);
    const confidence = loc.municipality === "ogólnopolskie"
        ? "national"
        : (0, coords_1.coordsFor)(loc.municipality)
            ? "verified"
            : "needs_audit";
    const isGridOrPlant = codes.some((c) => c.startsWith("4525") || c.startsWith("4523"));
    let horizon = "now";
    let horizonReason = "Standardowe zamówienie/projekt bez kodu korytarza sieciowego";
    if (confidence === "needs_audit") {
        horizon = "unclear";
        horizonReason = "Brak potwierdzonych współrzędnych — wymaga ręcznego audytu";
    }
    else if (isGridOrPlant) {
        horizon = "future";
        horizonReason = "Kody 4523*/4525* — sygnał infrastruktury/korytarza, nie gotowy popyt lokalny";
    }
    const confirmedSources = ["Ogłoszenie / zamawiający"];
    const missingEvidence = [
        "Status umowy / etap postępowania",
        "Kontekst rynku i ograniczeń (GUS/MPZP/PSE)",
    ];
    const value = notice.value && typeof notice.value.amount === "number"
        ? { status: "confirmed", ...notice.value }
        : { status: "missing" };
    if (value.status === "confirmed") {
        confirmedSources.push("Wartość z podstawą (proc/lot/total)");
    }
    else {
        missingEvidence.unshift("Wartość z podstawą (proc/lot/total)");
    }
    if (confidence === "verified") {
        confirmedSources.push("Lokalizacja potwierdzona");
    }
    else {
        missingEvidence.push(confidence === "national"
            ? "Lokalizacja ogólnopolska (brak gminy)"
            : "Lokalizacja wymaga audytu");
    }
    return {
        id: notice.id,
        url: notice.url,
        date: notice.date,
        checkedAt,
        title,
        buyer,
        codes,
        procedure: notice.procedure,
        kind: notice.kind,
        horizon,
        horizonReason,
        value,
        location: {
            municipality: loc.municipality,
            source: loc.source,
            confidence,
        },
        confirmedSources,
        missingEvidence,
        completenessLabel: `${confirmedSources.length}/${ALL_EVIDENCE_SLOTS.length}`,
    };
}
const registryCache_1 = require("./registryCache");
function formatAuditStamp(iso) {
    const parsed = new Date(iso);
    if (Number.isNaN(parsed.getTime()))
        return iso;
    return parsed.toISOString().replace("T", " ").slice(0, 16) + " UTC";
}
function resolveEvidenceGeo(teryt, cadastralId) {
    const trimmedTeryt = teryt.trim();
    if ((0, energy_contract_1.isValidTerytCode)("teryt_gmina", trimmedTeryt)) {
        return { level: "teryt_gmina", code: trimmedTeryt };
    }
    if ((0, energy_contract_1.isValidTerytCode)("teryt_powiat", trimmedTeryt)) {
        return { level: "teryt_powiat", code: trimmedTeryt };
    }
    if ((0, energy_contract_1.isValidTerytCode)("teryt_wojewodztwo", trimmedTeryt)) {
        return { level: "teryt_wojewodztwo", code: trimmedTeryt };
    }
    const fallbackCode = (cadastralId ?? "").trim();
    if ((0, energy_contract_1.isValidTerytCode)("obszar_dzialka", fallbackCode)) {
        return { level: "obszar_dzialka", code: fallbackCode };
    }
    return null;
}
function buildLookupObservation(source, lookup, stamp, teryt, cadastralId) {
    const geo = resolveEvidenceGeo(teryt, cadastralId);
    if (!geo)
        return null;
    const observedAt = lookup.checkedAt ?? stamp;
    if (lookup.status === "verified") {
        return (0, energy_contract_1.normalizeMetricObservation)({
            value: null,
            unit: "brak",
            source,
            observedAt,
            geo,
            status: "wartosc_raportowana",
        });
    }
    if (lookup.status === "stale") {
        return (0, energy_contract_1.normalizeMetricObservation)({
            value: null,
            unit: "brak",
            source,
            observedAt,
            geo,
            status: "estymacja",
        });
    }
    return (0, energy_contract_1.createMissingObservation)(source, observedAt, geo);
}
function buildDealEvidenceCard(deal, checkedAt = new Date().toISOString(), registryCache) {
    const stamp = formatAuditStamp(checkedAt);
    const completedChecks = deal.parcel.siteChecks.filter((c) => c.status === "completed").length;
    const totalChecks = deal.parcel.siteChecks.length;
    const confirmedFacts = [
        `Teczka: ${deal.stage} — technologia ${deal.tech}`,
        `Działka: ${deal.parcel.areaHa !== undefined && deal.parcel.areaHa !== null ? `${deal.parcel.areaHa} ha` : "brak"} — TERYT ${deal.parcel.teryt || deal.gmina.teryt || "brak"}`,
        `Badania terenowe zamknięte: ${completedChecks}/${totalChecks}`,
    ];
    const modeledSignals = [
        `Sygnał popytu (model): ${deal.gmina.demandTrendScore}/100 — nie jest faktem źródłowym`,
        `Presja sieciowa (model): ${deal.gmina.gridPressureScore}/100 — wymaga potwierdzenia OSD/PSE`,
    ];
    const teryt = deal.parcel.teryt || deal.gmina.teryt || "";
    const cadastralId = deal.parcel.cadastralId;
    const mpzpLookup = (0, registryCache_1.lookupRegistryCache)(registryCache, {
        source: "MPZP/WZ",
        teryt,
        cadastralId,
        nowIso: checkedAt,
    });
    const pseLookup = (0, registryCache_1.lookupRegistryCache)(registryCache, {
        source: "OSD/PSE",
        teryt,
        cadastralId,
        nowIso: checkedAt,
    });
    const gusLookup = (0, registryCache_1.lookupRegistryCache)(registryCache, {
        source: "GUS/BDL",
        teryt,
        nowIso: checkedAt,
    });
    const missingEvidence = [];
    const lookupObservations = {};
    if (mpzpLookup.status === "verified") {
        confirmedFacts.push(`MPZP/WZ (cache): ${mpzpLookup.summary} [odczyt: ${formatAuditStamp(mpzpLookup.checkedAt ?? checkedAt)}]`);
    }
    else {
        missingEvidence.push(`MPZP/WZ [status: ${mpzpLookup.status === "stale" ? "przeterminowany (nie zero)" : "brak w źródle (nie zero)"}; ${mpzpLookup.summary}; odczyt: ${stamp}]`);
    }
    if (pseLookup.status === "verified") {
        confirmedFacts.push(`OSD/PSE (cache): ${pseLookup.summary} [odczyt: ${formatAuditStamp(pseLookup.checkedAt ?? checkedAt)}]`);
    }
    else {
        missingEvidence.push(`OSD/PSE [status: ${pseLookup.status === "stale" ? "przeterminowany (nie zero)" : "brak w źródle (nie zero)"}; ${pseLookup.summary}; odczyt: ${stamp}]`);
    }
    if (gusLookup.status === "verified") {
        confirmedFacts.push(`GUS/BDL (cache): ${gusLookup.summary} [odczyt: ${formatAuditStamp(gusLookup.checkedAt ?? checkedAt)}]`);
    }
    else {
        missingEvidence.push(`GUS/BDL [status: ${gusLookup.status === "stale" ? "przeterminowany (nie zero)" : "brak w źródle (nie zero)"}; ${gusLookup.summary}; odczyt: ${stamp}]`);
    }
    if (completedChecks < totalChecks) {
        missingEvidence.unshift(`Komplet badań terenowych (${completedChecks}/${totalChecks} zamknięte; odczyt: ${stamp})`);
    }
    const totalSlots = confirmedFacts.length + missingEvidence.length;
    return {
        dealId: deal.id,
        title: deal.title,
        municipality: deal.parcel.municipality,
        voivodeship: deal.parcel.voivodeship,
        teryt: deal.parcel.teryt || deal.gmina.teryt || "",
        checkedAt,
        confirmedFacts,
        modeledSignals,
        missingEvidence,
        completenessLabel: `${confirmedFacts.length}/${totalSlots}`,
        lookupObservations,
    };
}
function escapeCsvCell(value) {
    const normalized = String(value ?? "").replace(/\r?\n/g, " ");
    const safe = /^[=+\-@\t\r]/.test(normalized) ? `'${normalized}` : normalized;
    return `"${safe.replace(/"/g, '""')}"`;
}
function serializeDealEvidenceJson(cards) {
    return JSON.stringify({
        exportedAt: new Date().toISOString(),
        count: cards.length,
        items: cards,
    }, null, 2);
}
function serializeDealEvidenceCsv(cards) {
    const header = [
        "dealId",
        "title",
        "municipality",
        "voivodeship",
        "teryt",
        "checkedAt",
        "completenessLabel",
        "confirmedFacts",
        "modeledSignals",
        "missingEvidence",
    ]
        .map(escapeCsvCell)
        .join(";");
    const rows = cards.map((card) => [
        card.dealId,
        card.title,
        card.municipality,
        card.voivodeship,
        card.teryt,
        card.checkedAt,
        card.completenessLabel,
        card.confirmedFacts.join(" | "),
        card.modeledSignals.join(" | "),
        card.missingEvidence.join(" | "),
    ]
        .map(escapeCsvCell)
        .join(";"));
    return [header, ...rows].join("\n");
}
