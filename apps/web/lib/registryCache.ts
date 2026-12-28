export type RegistrySource = "MPZP/WZ" | "OSD/PSE" | "GUS/BDL";

export type RegistryCacheStatus = "verified" | "stale" | "missing_source";

export type RegistryCacheEntry = {
  source: RegistrySource;
  teryt: string;
  cadastralId?: string | null;
  summary: string;
  checkedAt: string;
  ttlMs: number;
};

export type RegistryCacheLookup = {
  source: RegistrySource;
  status: RegistryCacheStatus;
  checkedAt: string | null;
  summary: string;
  fromCache: boolean;
};

export type RegistryCacheStore = Map<string, RegistryCacheEntry>;

export function buildRegistryCacheKey(
  source: RegistrySource,
  teryt: string,
  cadastralId?: string | null
): string {
  const normalizedTeryt = (teryt ?? "").trim();
  const normalizedParcel = source === "GUS/BDL" ? "" : (cadastralId ?? "").trim();
  return normalizedParcel
    ? `${source}:${normalizedTeryt}:${normalizedParcel}`
    : `${source}:${normalizedTeryt}`;
}

export function createRegistryCacheStore(
  entries: RegistryCacheEntry[] = []
): RegistryCacheStore {
  const store: RegistryCacheStore = new Map();
  for (const entry of entries) {
    store.set(
      buildRegistryCacheKey(entry.source, entry.teryt, entry.cadastralId),
      entry
    );
  }
  return store;
}

export function lookupRegistryCache(
  store: RegistryCacheStore | undefined,
  params: {
    source: RegistrySource;
    teryt: string;
    cadastralId?: string | null;
    nowIso: string;
  }
): RegistryCacheLookup {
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

  const parcelKey = buildRegistryCacheKey(
    params.source,
    params.teryt,
    params.cadastralId
  );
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
  const isExpired =
    Number.isFinite(nowMs) &&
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

export const REGISTRY_DEFAULT_TTL_MS: Record<RegistrySource, number> = {
  "OSD/PSE": 24 * 60 * 60 * 1000,
  "MPZP/WZ": 7 * 24 * 60 * 60 * 1000,
  "GUS/BDL": 30 * 24 * 60 * 60 * 1000,
};

export type RegistryCacheSnapshot = {
  version: 1;
  savedAt: string;
  entries: RegistryCacheEntry[];
};

export function serializeRegistryCacheSnapshot(
  store: RegistryCacheStore,
  savedAt = new Date().toISOString()
): RegistryCacheSnapshot {
  return {
    version: 1,
    savedAt,
    entries: Array.from(store.values()),
  };
}

export function hydrateRegistryCacheStore(
  raw: unknown
): RegistryCacheStore {
  if (!raw || typeof raw !== "object") {
    return createRegistryCacheStore([]);
  }
  const candidate = raw as Partial<RegistryCacheSnapshot>;
  if (candidate.version !== 1 || !Array.isArray(candidate.entries)) {
    return createRegistryCacheStore([]);
  }

  const validEntries = candidate.entries.filter((entry): entry is RegistryCacheEntry => {
    if (!entry || typeof entry !== "object") return false;
    const validSource =
      entry.source === "MPZP/WZ" ||
      entry.source === "OSD/PSE" ||
      entry.source === "GUS/BDL";
    return (
      validSource &&
      typeof entry.teryt === "string" &&
      entry.teryt.trim().length > 0 &&
      typeof entry.summary === "string" &&
      typeof entry.checkedAt === "string" &&
      typeof entry.ttlMs === "number" &&
      Number.isFinite(entry.ttlMs) &&
      entry.ttlMs >= 0
    );
  });

  return createRegistryCacheStore(validEntries);
}

export const REGISTRY_CACHE_STORAGE_KEY = "grid-atlas:registry-cache:v1";

export function loadRegistryCacheFromStorage(): RegistryCacheStore {
  if (typeof window === "undefined") {
    return createRegistryCacheStore([]);
  }
  try {
    const raw = window.localStorage.getItem(REGISTRY_CACHE_STORAGE_KEY);
    if (!raw) return createRegistryCacheStore([]);
    return hydrateRegistryCacheStore(JSON.parse(raw));
  } catch {
    return createRegistryCacheStore([]);
  }
}

export function saveRegistryCacheToStorage(
  store: RegistryCacheStore,
  savedAt = new Date().toISOString()
): void {
  if (typeof window === "undefined") return;
  try {
    const snapshot = serializeRegistryCacheSnapshot(store, savedAt);
    window.localStorage.setItem(
      REGISTRY_CACHE_STORAGE_KEY,
      JSON.stringify(snapshot)
    );
  } catch {
    // Ignoruj b??dy kwoty/prywatnego trybu storage
  }
}

export function upsertRegistryCacheEntry(
  store: RegistryCacheStore,
  entry: RegistryCacheEntry
): RegistryCacheStore {
  const next: RegistryCacheStore = new Map(store);
  next.set(
    buildRegistryCacheKey(entry.source, entry.teryt, entry.cadastralId),
    entry
  );
  return next;
}
