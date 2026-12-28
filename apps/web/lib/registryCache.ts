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
  const normalizedTeryt = teryt.trim();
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
      summary: "brak w ?r?dle (nie zero)",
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
      summary: "brak w ?r?dle (nie zero)",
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
