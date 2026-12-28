"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.normalizeGeoKey = normalizeGeoKey;
exports.filterDealsByTechAndStage = filterDealsByTechAndStage;
exports.getPendingMilestones = getPendingMilestones;
exports.getPendingSiteChecks = getPendingSiteChecks;
exports.getBlockedPillars = getBlockedPillars;
function normalizeGeoKey(municipality, voivodeship, teryt) {
    if (teryt && teryt.trim().length > 0) {
        return `teryt:${teryt.trim()}`;
    }
    const m = municipality.trim().toLowerCase();
    const v = voivodeship.trim().toLowerCase();
    return `${v}|${m}`;
}
function filterDealsByTechAndStage(deals, opts) {
    const q = (opts.query ?? "").trim().toLowerCase();
    const woj = (opts.voivodeship ?? "").trim().toLowerCase();
    return deals.filter((deal) => {
        if (opts.tech && opts.tech !== "all" && deal.tech !== opts.tech) {
            return false;
        }
        if (opts.stage && opts.stage !== "all" && deal.stage !== opts.stage) {
            return false;
        }
        if (woj && woj !== "wszystkie" && deal.gmina.voivodeship.toLowerCase() !== woj) {
            return false;
        }
        if (q) {
            const checkLabels = (deal.parcel?.siteChecks ?? []).map((c) => c.label);
            const haystack = [
                deal.title,
                deal.gmina.municipality,
                deal.gmina.voivodeship,
                deal.gmina.teryt ?? "",
                deal.parcel?.cadastralId ?? "",
                deal.grid.substationName ?? "",
                deal.userNotes,
                ...deal.gmina.largeLoadSignals,
                ...checkLabels,
            ]
                .join(" ")
                .toLowerCase();
            if (!haystack.includes(q)) {
                return false;
            }
        }
        return true;
    });
}
function getPendingMilestones(deal) {
    return deal.grid.milestones.filter((m) => !m.completed);
}
function getPendingSiteChecks(deal) {
    return (deal.parcel?.siteChecks ?? []).filter((c) => c.status !== "completed");
}
function getBlockedPillars(deal) {
    const keys = [
        "land",
        "permitting",
        "grid",
        "offtake",
    ];
    return keys.filter((k) => deal.pillars[k].status === "blocked");
}
