import { VOIVODESHIPS_PL } from "./voivodeships";

export interface VoivodeshipOption {
  code: string;
  name: string;
}

function normalizeKey(input: string): string {
  return input
    .trim()
    .toLowerCase()
    .normalize("NFD")
    .replace(/\p{Diacritic}/gu, "")
    .replace(/\s+/g, " ");
}

export function resolveVoivodeship(raw: string | null | undefined): VoivodeshipOption | null {
  if (!raw) return null;
  const normalized = normalizeKey(raw);
  if (!normalized || normalized === "all" || normalized === "wszystkie") {
    return null;
  }

  const entries = Object.entries(VOIVODESHIPS_PL) as Array<[string, string]>;
  const match = entries.find(([code, name]) => {
    const cleanCode = normalizeKey(code);
    const cleanName = normalizeKey(name);
    const withoutPrefix = normalizeKey(name.replace(/^wojew[oó]dztwo\s+/i, ""));
    return (
      normalized === cleanCode ||
      normalized === cleanName ||
      normalized === withoutPrefix
    );
  });

  if (!match) return null;
  return { code: match[0], name: match[1] };
}

export function buildExportQuery(params: {
  voivodeship?: string | null;
  q?: string | null;
  status?: string | null;
  window?: string | null;
}): string {
  const search = new URLSearchParams();
  const resolved = resolveVoivodeship(params.voivodeship);
  if (resolved) {
    search.set("voivodeship", resolved.code);
  }
  if (params.q && params.q.trim().length > 0) {
    search.set("q", params.q.trim());
  }
  if (params.status) {
    search.set("status", params.status);
  }
  if (params.window) {
    search.set("window", params.window);
  }
  const qs = search.toString();
  return qs ? `/export?${qs}` : "/export";
}
