// Kody CPV: elektrownie, linie energetyczne, stacje elektroenergetyczne, fotowoltaika
export const CPV = ["45251000", "45231400", "45232220", "45232221", "09331200", "09332000"];

const URL_TED = process.env.TED_API_URL ?? "https://api.ted.europa.eu/v3/notices/search";
// TED pozwala na max 250 ogłoszeń na stronę; pobieramy kilka stron naraz
const PAGE_SIZE = 250;
const PAGES = 4;

const list = (value: unknown): string[] => [value ?? []].flat() as string[];

export type Notice = { id: string; date: string; title: string; buyer: string; url: string; codes: string[]; deadlines: string[]; procedure?: string; kind?: string; deadlineType?: string; earlier?: { id: string; url: string }[] };

async function fetchPage(page: number): Promise<any[]> {
  const response = await fetch(URL_TED, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      query: `buyer-country=POL AND classification-cpv IN (${CPV.join(" ")}) SORT BY publication-date DESC`,
      fields: ["publication-number", "notice-title", "publication-date", "buyer-name", "classification-cpv", "deadline-receipt-tender-date-lot", "deadline-receipt-request", "procedure-identifier", "notice-type"],
      limit: PAGE_SIZE,
      page,
    }),
    cache: "no-store",
    signal: AbortSignal.timeout(30000),
  });
  if (!response.ok) throw new Error(`TED: HTTP ${response.status} ${await response.text()}`);
  const data = await response.json();
  return data.notices ?? [];
}

const toNotice = (n: any): Notice => ({
  id: n["publication-number"],
  date: String(n["publication-date"] ?? "").slice(0, 10),
  title: n["notice-title"]?.pol ?? n["notice-title"]?.eng ?? "(brak tytułu)",
  buyer: n["buyer-name"]?.pol?.[0] ?? "(brak nazwy zamawiającego)",
  url: `https://ted.europa.eu/pl/notice/-/detail/${n["publication-number"]}`,
  codes: [n["classification-cpv"] ?? []].flat(),
  deadlines: list(n["deadline-receipt-tender-date-lot"]).length > 0 ? list(n["deadline-receipt-tender-date-lot"]) : list(n["deadline-receipt-request"]),
  deadlineType: list(n["deadline-receipt-tender-date-lot"]).length === 0 && list(n["deadline-receipt-request"]).length > 0 ? "wnioski" : "",
  kind: String(n["notice-type"] ?? ""),
  procedure: String([n["procedure-identifier"] ?? ""].flat()[0] ?? ""),
});

async function download(): Promise<Notice[]> {
  const results = await Promise.allSettled(Array.from({ length: PAGES }, (_, i) => fetchPage(i + 1)));
  const rows: any[] = [];
  for (let i = 0; i < results.length; i++) {
    const r = results[i];
    if (r.status === "fulfilled") {
      rows.push(...r.value);
      continue;
    }
    if (i === 0) throw r.reason; // bez pierwszej strony nie ma nic do pokazania
    console.error(`TED: strona ${i + 1} nie została pobrana, pokazuję ${rows.length} ogłoszeń`, r.reason);
    break; // zatrzymujemy się, żeby nie zostawić dziury w środku
  }
  return rows.map(toNotice);
}

// Pamięć podręczna: pobranie 4 stron trwa kilka sekund, więc nie robimy tego przy każdym wejściu na stronę
const TTL_MS = 10 * 60 * 1000;
let cache: { at: number; data: Notice[] } | null = null;
let pending: Promise<Notice[]> | null = null;

export async function getNotices(opts: { force?: boolean } = {}): Promise<Notice[]> {
  if (!opts.force && cache && Date.now() - cache.at < TTL_MS) return cache.data;
  if (!opts.force && pending) return pending;
  const run: Promise<Notice[]> = download()
    .then((data) => {
      cache = { at: Date.now(), data };
      return data;
    })
    .catch((error) => {
      if (!opts.force && cache) {
        console.error("TED: błąd pobierania, pokazuję wcześniej pobrane dane", error);
        return cache.data;
      }
      throw error;
    })
    .finally(() => {
      if (pending === run) pending = null;
    });
  pending = run;
  return run;
}