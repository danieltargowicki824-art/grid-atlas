export type DealSourceInput = {
  title?: string | null;
  tech?: "pv" | "wind" | "bess" | string | null;
  userNotes?: string | null;
  parcel?: {
    sourceUrl?: string | null;
  } | null;
  gmina?: {
    voivodeship?: string | null;
    municipality?: string | null;
  } | null;
};

export function buildMapHref(deal: DealSourceInput | null | undefined): string {
  const params = new URLSearchParams();
  if (deal?.gmina?.voivodeship) params.set("woj", deal.gmina.voivodeship);
  if (deal?.gmina?.municipality) params.set("gmina", deal.gmina.municipality);
  if (deal?.tech === "bess" || deal?.tech === "pv" || deal?.tech === "wind") {
    params.set("bucket", "BESS_OZE");
  }
  const query = params.toString();
  return query ? `/mapa?${query}` : "/mapa";
}

export function detectDealSource(deal: DealSourceInput | null | undefined): string {
  const url = String(deal?.parcel?.sourceUrl ?? "").toLowerCase();
  const notes = String(deal?.userNotes ?? "").toLowerCase();
  const title = String(deal?.title ?? "").toLowerCase();
  const combined = `${url} ${notes} ${title}`;

  if (url.includes("ted.europa.eu") || /\bted\b/.test(combined)) return "TED";
  if (url.includes("ezamowienia.gov.pl") || url.includes("bzp") || /\bbzp\b/.test(combined)) return "BZP";
  if (url.includes("bip") || /\bbip\b/.test(combined)) return "BIP";
  if (deal?.parcel?.sourceUrl) {
    try {
      return new URL(deal.parcel.sourceUrl).hostname;
    } catch {
      return deal.parcel.sourceUrl;
    }
  }
  return "Inne źródło";
}

export function matchesAllSourcesQuery(
  deal: DealSourceInput | null | undefined,
  query: string | null | undefined
): boolean {
  const q = String(query ?? "").trim().toLowerCase();
  if (!q) return true;
  const hay = [
    deal?.title,
    deal?.userNotes,
    deal?.parcel?.sourceUrl,
    deal?.gmina?.voivodeship,
    deal?.gmina?.municipality,
    detectDealSource(deal),
  ]
    .filter(Boolean)
    .join(" ")
    .toLowerCase();
  return hay.includes(q);
}