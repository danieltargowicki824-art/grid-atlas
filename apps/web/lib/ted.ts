// Kody CPV: elektrownie, linie energetyczne, stacje elektroenergetyczne, fotowoltaika
export const CPV = ["45251000", "45231400", "45232220", "45232221", "09331200", "09332000"];

const list = (value: unknown): string[] => [value ?? []].flat() as string[];

export type Notice = { id: string; date: string; title: string; buyer: string; url: string; codes: string[]; deadlines: string[]; procedure?: string; kind?: string; deadlineType?: string; earlier?: { id: string; url: string }[] };

export async function getNotices(): Promise<Notice[]> {
  const response = await fetch("https://api.ted.europa.eu/v3/notices/search", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      query: `buyer-country=POL AND classification-cpv IN (${CPV.join(" ")}) SORT BY publication-date DESC`,
      fields: ["publication-number", "notice-title", "publication-date", "buyer-name", "classification-cpv", "deadline-receipt-tender-date-lot", "deadline-receipt-request", "procedure-identifier", "notice-type"],
      limit: 200,
    }),
    cache: "no-store",
    signal: AbortSignal.timeout(15000),
  });
  if (!response.ok) throw new Error(`TED: HTTP ${response.status} ${await response.text()}`);
  const data = await response.json();
  return data.notices.map((n: any) => ({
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
  }));
}