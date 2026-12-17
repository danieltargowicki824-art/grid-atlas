// Gotowa wiadomość z nowymi przetargami (na razie tylko do podglądu, nic nie jest wysyłane)
import type { Classification } from "./classify";
import type { GridPredictSignal } from "./grid-predict";
import type { LocationGuess } from "./location";
import type { Notice } from "./ted";

export type DigestBucket = "BESS_OZE" | "HV_GRID";

export type RegionFilter = {
  voivodeship?: string;
  municipality?: string;
};

export type DigestFilter = RegionFilter & {
  bucket?: DigestBucket;
  predictSignal?: GridPredictSignal;
  scoreTender?: (
    title: string,
    buyer: string,
    signal: GridPredictSignal
  ) => { matchedBucket: "BESS_OZE" | "HV_GRID" | "OTHER" };
};

// Funkcje pomocnicze podajemy z zewnątrz (tak samo działa to w testach i w aplikacji)
export type Helpers = {
  latestVersions: (items: any[]) => Notice[];
  deadlineLabel: (dates: string[], today: string, kind?: string, type?: string) => string;
  isActive: (n: any, today: string) => boolean;
  classifyInvestment?: (title: string, codes?: string[]) => Classification;
  guessLocation?: (title: string, buyer?: string) => LocationGuess;
  matchesRegion?: (loc: LocationGuess, region: RegionFilter) => boolean;
};

const EMPTY_SIGNAL: GridPredictSignal = {
  focus: "BALANCED",
  label: "Równowaga sieci",
  rationale: "Brak danych PSE — tryb zrównoważony.",
  avgSpreadMw: 0,
  maxPeakMw: 0,
  maxWindMw: 0,
  maxPvMw: 0,
};

export function buildDigest(
  items: Notice[],
  unread: Set<string>,
  today: string,
  h: Helpers,
  filter?: DigestFilter
): { subject: string; body: string; count: number } {
  const hasRegionFilter = Boolean(filter?.voivodeship?.trim() || filter?.municipality?.trim());
  const bucketFilter = filter?.bucket;
  if (hasRegionFilter && !(h.guessLocation && h.matchesRegion)) {
    throw new Error("Filtr regionu wymaga guessLocation i matchesRegion w helpers");
  }
  if (bucketFilter && !filter?.scoreTender) {
    throw new Error("Filtr bucket wymaga scoreTender w opcjach filtra");
  }
  const signal = filter?.predictSignal ?? EMPTY_SIGNAL;
  const fresh = h
    .latestVersions(items)
    .filter((n) => unread.has(n.id) || (n.earlier ?? []).some((e) => unread.has(e.id)))
    .filter((n) => !hasRegionFilter || h.matchesRegion!(h.guessLocation!(n.title, n.buyer), filter!))
    .filter((n) => {
      if (!bucketFilter) return true;
      return filter!.scoreTender!(n.title, n.buyer ?? "", signal).matchedBucket === bucketFilter;
    });
  const lines = fresh.map((n) => {
    const open = h.isActive(n, today) ? "" : " [zakończone]";
    const cls = h.classifyInvestment?.(n.title, n.codes);
    const loc = h.guessLocation?.(n.title, n.buyer);
    const metaTag = cls
      ? `\n  Sektor: ${cls.sector} (pewność: ${cls.confidence}${cls.needsReview ? ", do sprawdzenia" : ""})`
      : "";
    const locTag = loc && loc.source !== "brak"
      ? `\n  Trop lokalizacji (szacowany, do weryfikacji): ${loc.label} [źródło: ${loc.source}]`
      : "";
    return `- ${n.title}${open}${metaTag}${locTag}\n  Zamawiający: ${n.buyer || "brak danych"}\n  ${h.deadlineLabel(n.deadlines, today, n.kind ?? "", n.deadlineType ?? "")}\n  ${n.url}`;
  });
  const subject = fresh.length === 0 ? "GRID ATLAS: brak nowych przetargów" : `GRID ATLAS: nowe przetargi (${fresh.length})`;
  const body = fresh.length === 0
    ? "Od ostatniego sprawdzenia nie pojawiło się nic nowego."
    : `Nowe przetargi od ostatniego sprawdzenia (${fresh.length}):\n\n${lines.join("\n\n")}\n\nŹródło: TED (ted.europa.eu). Dane pobrane ${today}.`;
  return { subject, body, count: fresh.length };
}