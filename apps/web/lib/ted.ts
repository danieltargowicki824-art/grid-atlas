import { writeGeoAudit } from "./geo-audit";
import { guessLocation } from "./location";
import { coordsFor } from "./coords";
// Kody CPV: elektrownie, linie energetyczne, stacje elektroenergetyczne, fotowoltaika
export const CPV = ["45251000", "45231400", "45232220", "45232221", "09331200", "09332000"];

const DEFAULT_URL_TED = "https://api.ted.europa.eu/v3/notices/search";
const PAGE_SIZE = 250;
const PAGES = 4;
const CACHE_TTL_MS = 10 * 60 * 1000;

const list = (value: unknown): string[] => [value ?? []].flat() as string[];

// Wartosc zamowienia z TED. currency = "?" gdy TED nie podal waluty (nie zakladamy PLN).
// basis: proc = szacowana wartosc postepowania, lot = suma podanych wartosci czesci, total = wartosc laczna.
export type NoticeValue = { amount: number; currency: string; basis: "proc" | "lot" | "total" };

const numbers = (v: unknown): number[] =>
  list(v).map((x) => Number(x)).filter((x) => Number.isFinite(x) && x > 0);
const firstText = (v: unknown): string => String(list(v)[0] ?? "").trim();

export function pickValue(n: any): NoticeValue | undefined {
  const proc = numbers(n["estimated-value-proc"]);
  if (proc.length > 0) {
    return { amount: proc[0], currency: firstText(n["estimated-value-cur-proc"]) || "?", basis: "proc" };
  }
  const lots = numbers(n["estimated-value-lot"]);
  if (lots.length > 0) {
    const curs = Array.from(new Set(list(n["estimated-value-cur-lot"]).map((c) => String(c))));
    if (curs.length <= 1) {
      return { amount: lots.reduce((a, b) => a + b, 0), currency: curs[0] || "?", basis: "lot" };
    }
  }
  const total = numbers(n["total-value"]);
  if (total.length > 0) {
    return { amount: total[0], currency: firstText(n["total-value-cur"]) || "?", basis: "total" };
  }
  return undefined;
}

export type Notice = {
  id: string;
  date: string;
  title: string;
  buyer: string;
  url: string;
  codes: string[];
  deadlines: string[];
  procedure?: string;
  kind?: string;
  deadlineType?: string;
  value?: NoticeValue;
  earlier?: { id: string; url: string }[];
};

export type GetNoticesOptions = {
  force?: boolean;
};

type CacheEntry = { expiresAt: number; notices: Notice[] };
let cache: CacheEntry | null = null;

function mapNotices(rawNotices: any[]): Notice[] {
  return rawNotices.map((n: any) => ({
    id: n["publication-number"],
    date: String(n["publication-date"] ?? "").slice(0, 10),
    title: n["notice-title"]?.pol ?? n["notice-title"]?.eng ?? "(brak tytułu)",
    buyer: n["buyer-name"]?.pol?.[0] ?? "(brak nazwy zamawiającego)",
    url: `https://ted.europa.eu/pl/notice/-/detail/${n["publication-number"]}`,
    codes: [n["classification-cpv"] ?? []].flat(),
    deadlines:
      list(n["deadline-receipt-tender-date-lot"]).length > 0
        ? list(n["deadline-receipt-tender-date-lot"])
        : list(n["deadline-receipt-request"]),
    deadlineType:
      list(n["deadline-receipt-tender-date-lot"]).length === 0 &&
      list(n["deadline-receipt-request"]).length > 0
        ? "wnioski"
        : "",
    kind: String(n["notice-type"] ?? ""),
    procedure: String([n["procedure-identifier"] ?? ""].flat()[0] ?? ""),
    value: pickValue(n),
  }));
}

async function fetchPage(urlTed: string, page: number): Promise<any[]> {
  const response = await fetch(urlTed, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      query: `buyer-country=POL AND classification-cpv IN (${CPV.join(" ")}) SORT BY publication-date DESC`,
      fields: [
        "publication-number",
        "notice-title",
        "publication-date",
        "buyer-name",
        "classification-cpv",
        "deadline-receipt-tender-date-lot",
        "deadline-receipt-request",
        "procedure-identifier",
        "notice-type", "estimated-value-proc", "estimated-value-cur-proc", "estimated-value-lot", "estimated-value-cur-lot", "total-value", "total-value-cur",
      ],
      limit: PAGE_SIZE,
      page,
    }),
    cache: "no-store",
    signal: AbortSignal.timeout(15000),
  });

  if (!response.ok) {
    throw new Error(`TED: HTTP ${response.status} ${await response.text()}`);
  }

  const data = await response.json();
  return Array.isArray(data.notices) ? data.notices : [];
}

export async function getNotices(options: GetNoticesOptions = {}): Promise<Notice[]> {
  const force = options.force === true;
  const now = Date.now();

  if (!force && cache && cache.expiresAt > now) {
    return cache.notices;
  }

  const urlTed = process.env.TED_API_URL ?? DEFAULT_URL_TED;
  const firstRaw = await fetchPage(urlTed, 1);
  const collected: any[] = [...firstRaw];

  if (firstRaw.length === PAGE_SIZE) {
    for (let page = 2; page <= PAGES; page++) {
      try {
        const pageRaw = await fetchPage(urlTed, page);
        collected.push(...pageRaw);
      } catch {
        break;
      }
    }
  }

  const seen = new Set<string>();
  const unique = collected.filter((n) => {
    const id = String(n?.["publication-number"] ?? "");
    if (!id || seen.has(id)) return false;
    seen.add(id);
    return true;
  });

  const mapped = mapNotices(unique);
  cache = { expiresAt: now + CACHE_TTL_MS, notices: mapped };
  try {
    const unmapped = mapped
      .map((n) => {
        const loc = guessLocation(n.title ?? "", n.buyer ?? "");
        const hasCoords = Boolean(coordsFor(loc.municipality));
        return { n, loc, hasCoords };
      })
      .filter(({ loc, hasCoords }) => !hasCoords && loc.municipality !== "ogólnopolskie");
    writeGeoAudit({
      updatedAt: new Date(now).toISOString(),
      totalNotices: mapped.length,
      unmappedCount: unmapped.length,
      samples: unmapped.slice(0, 10).map(({ n, loc }) => ({
        id: String(n.id ?? ""),
        buyer: String(n.buyer ?? ""),
        title: String(n.title ?? ""),
        municipality: loc.municipality,
        source: loc.source,
      })),
    });
    if (unmapped.length > 0) {
      console.warn("[geo-audit] unmapped notices:", unmapped.length, unmapped.slice(0, 5).map((x) => x.n.id));
    }
  } catch {
    // Audyt nie może blokować zwrócenia ogłoszeń
  }
  return mapped;
}