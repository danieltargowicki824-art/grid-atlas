"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.REGISTRY_CACHE_STORAGE_KEY = exports.REGISTRY_DEFAULT_TTL_MS = void 0;
exports.buildRegistryCacheKey = buildRegistryCacheKey;
exports.createRegistryCacheStore = createRegistryCacheStore;
exports.lookupRegistryCache = lookupRegistryCache;
exports.serializeRegistryCacheSnapshot = serializeRegistryCacheSnapshot;
exports.hydrateRegistryCacheStore = hydrateRegistryCacheStore;
exports.loadRegistryCacheFromStorage = loadRegistryCacheFromStorage;
exports.saveRegistryCacheToStorage = saveRegistryCacheToStorage;
exports.upsertRegistryCacheEntry = upsertRegistryCacheEntry;
function buildRegistryCacheKey(source, teryt, cadastralId) {
    const normalizedTeryt = (teryt ?? "").trim();
    const normalizedParcel = source === "GUS/BDL" ? "" : (cadastralId ?? "").trim();
    return normalizedParcel
        ? `${source}:${normalizedTeryt}:${normalizedParcel}`
        : `${source}:${normalizedTeryt}`;
}
function createRegistryCacheStore(entries = []) {
    const store = new Map();
    for (const entry of entries) {
        store.set(buildRegistryCacheKey(entry.source, entry.teryt, entry.cadastralId), entry);
    }
    return store;
}
function lookupRegistryCache(store, params) {
    const nowMs = Date.parse(params.nowIso);
    if (!store) {
        return {
            source: params.source,
            status: "missing_source",
            checkedAt: null,
            summary: "brak w źródle (nie zero)",
            fromCache: false,
        };
    }
    const parcelKey = buildRegistryCacheKey(params.source, params.teryt, params.cadastralId);
    const gminaKey = buildRegistryCacheKey(params.source, params.teryt, null);
    const entry = store.get(parcelKey) ?? store.get(gminaKey);
    if (!entry) {
        return {
            source: params.source,
            status: "missing_source",
            checkedAt: null,
            summary: "brak w źródle (nie zero)",
            fromCache: false,
        };
    }
    const checkedMs = Date.parse(entry.checkedAt);
    const isExpired = Number.isFinite(nowMs) &&
        Number.isFinite(checkedMs) &&
        nowMs - checkedMs > entry.ttlMs;
    if (isExpired) {
        return {
            source: params.source,
            status: "stale",
            checkedAt: entry.checkedAt,
            summary: `${entry.summary} [odczyt przeterminowany; nie zero]`,
            fromCache: true,
        };
    }
    return {
        source: params.source,
        status: "verified",
        checkedAt: entry.checkedAt,
        summary: entry.summary,
        fromCache: true,
    };
}
exports.REGISTRY_DEFAULT_TTL_MS = {
    "OSD/PSE": 24 * 60 * 60 * 1000,
    "MPZP/WZ": 7 * 24 * 60 * 60 * 1000,
    "GUS/BDL": 30 * 24 * 60 * 60 * 1000,
};
function serializeRegistryCacheSnapshot(store, savedAt = new Date().toISOString()) {
    return {
        version: 1,
        savedAt,
        entries: Array.from(store.values()),
    };
}
function hydrateRegistryCacheStore(raw) {
    if (!raw || typeof raw !== "object") {
        return createRegistryCacheStore([]);
    }
    const candidate = raw;
    if (candidate.version !== 1 || !Array.isArray(candidate.entries)) {
        return createRegistryCacheStore([]);
    }
    const validEntries = candidate.entries.filter((entry) => {
        if (!entry || typeof entry !== "object")
            return false;
        const validSource = entry.source === "MPZP/WZ" ||
            entry.source === "OSD/PSE" ||
            entry.source === "GUS/BDL";
        return (validSource &&
            typeof entry.teryt === "string" &&
            entry.teryt.trim().length > 0 &&
            typeof entry.summary === "string" &&
            typeof entry.checkedAt === "string" &&
            typeof entry.ttlMs === "number" &&
            Number.isFinite(entry.ttlMs) &&
            entry.ttlMs >= 0);
    });
    return createRegistryCacheStore(validEntries);
}
exports.REGISTRY_CACHE_STORAGE_KEY = "grid-atlas:registry-cache:v1";
function loadRegistryCacheFromStorage() {
    if (typeof window === "undefined") {
        return createRegistryCacheStore([]);
    }
    try {
        const raw = window.localStorage.getItem(exports.REGISTRY_CACHE_STORAGE_KEY);
        if (!raw)
            return createRegistryCacheStore([]);
        return hydrateRegistryCacheStore(JSON.parse(raw));
    }
    catch {
        return createRegistryCacheStore([]);
    }
}
function saveRegistryCacheToStorage(store, savedAt = new Date().toISOString()) {
    if (typeof window === "undefined")
        return;
    try {
        const snapshot = serializeRegistryCacheSnapshot(store, savedAt);
        window.localStorage.setItem(exports.REGISTRY_CACHE_STORAGE_KEY, JSON.stringify(snapshot));
    }
    catch {
        // Ignoruj b??dy kwoty/prywatnego trybu storage
    }
}
function upsertRegistryCacheEntry(store, entry) {
    const next = new Map(store);
    next.set(buildRegistryCacheKey(entry.source, entry.teryt, entry.cadastralId), entry);
    return next;
}
