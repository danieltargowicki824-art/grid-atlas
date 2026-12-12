// Dopasowanie automatyczne (hipoteza), nie zweryfikowany fakt.
export type InvestmentSector = "Energetyka" | "Kolej" | "Drogi" | "Przemysł" | "Inne";
export type MatchConfidence = "wysoka" | "średnia" | "niska";

export type Classification = {
  sector: InvestmentSector;
  confidence: MatchConfidence;
  needsReview: boolean;
  reasons: string[];
};

const ENERGY = /energ|elektr|fotowolt|słonecz|\bPV\b|\bOZE\b|\bGPZ\b|\bkV\b|biometan|biogaz|kogenerac|ciepłown|transformator|stacja elektroenergetyczn/i;
const RAIL = /\bkolej|\btorow|rozjazd|trakcj|ertms|etcs|pkp\b|pociąg|dworzec/i;
const ROAD = /\bdrog|autostrad|ekspresow|obwodnic|jezdni|mostow|wiadukt|chodnik|nawierzchni|zarząd dróg/i;
const INDUSTRY = /przemysł|fabryk|zakład produkcyjn|hutnictw|rafineri|magazyn|logisty|instalacj[aęy] przemysłow/i;
const STRONG_RAIL = /lini[aęeiy] kolejow|sieci trakcyjn|magistral[aęy] kolejow|węzeł kolejow|torowisk[aięy]|rozjazd[uae]?|tramwajow|ertms|etcs|pkp\b/i;
const STRONG_ROAD = /drog[aięy] (wojewódzk|krajow|powiatow|gminn)|dr[oó]g(\s+dla\s+pieszych|\s+i\s+rowerów)?\b|układ\s+drogow|w\s+ciąg[uą]?\s+drog[aięy]|budow[aęy] obwodnic|tras[aęy] szybkiego ruchu|centr[aęóy]?w?\s+przesiadkow[a-ząćęłńóśźż]*|zarząd\s+dróg(\s+i\s+mostów)?/i;
const STRONG_INDUSTRY = /zakład[uae]? produkcyjn|hal[aęy] przemysłow|park[uae]? przemysłow/i;

const TYPES: [string, string][] = [
  ["452314", "Linie energetyczne"],
  ["4523222", "Stacje elektroenergetyczne"],
  ["093312", "Fotowoltaika"],
  ["093320", "Fotowoltaika"],
  ["45251", "Elektrownie i ciepłownie"],
];

// TED podaje tytuł jako "Kraj – kategoria – właściwy tytuł"
export function shortTitle(full: string): string {
  const parts = full.split(" – ");
  return parts.length > 2 ? parts.slice(2).join(" – ") : full;
}

export function isEnergy(full: string): boolean {
  const hasEnergyWord = ENERGY.test(full) && !/system\s+monitoringu\s+miejskiego|monitoring[u]?\s+miejski/i.test(full);
  if (!hasEnergyWord && (STRONG_RAIL.test(full) || STRONG_ROAD.test(full))) {
    return false;
  }
  return hasEnergyWord;
}

export function types(codes: string[]): string[] {
  const found = TYPES.filter(([prefix]) => codes.some((c) => c.startsWith(prefix)));
  return [...new Set(found.map(([, name]) => name))];
}

export function classifyInvestment(full: string, codes: string[] = []): Classification {
  const cpvTypes = types(codes);
  const hasEnergyWord = ENERGY.test(full) && !/system\s+monitoringu\s+miejskiego|monitoring[u]?\s+miejski/i.test(full);
  const strongRail = STRONG_RAIL.test(full);
  const strongRoad = STRONG_ROAD.test(full);
  const hits: { sector: InvestmentSector; reason: string }[] = [];

  if (cpvTypes.length > 0 && (hasEnergyWord || (!strongRail && !strongRoad && !/zarząd\s+dróg/i.test(full)))) {
    hits.push({ sector: "Energetyka", reason: `CPV: ${cpvTypes.join(", ")}` });
  }
  if (hasEnergyWord) {
    hits.push({ sector: "Energetyka", reason: "słowa kluczowe: energetyka" });
  }
  if (RAIL.test(full)) {
    hits.push({ sector: "Kolej", reason: "słowa kluczowe: kolej" });
  }
  if (strongRail) {
    hits.push({ sector: "Kolej", reason: "dopasowanie szczegółowe: kolej" });
  }
  if (ROAD.test(full)) {
    hits.push({ sector: "Drogi", reason: "słowa kluczowe: drogi" });
  }
  if (strongRoad) {
    hits.push({ sector: "Drogi", reason: "dopasowanie szczegółowe: drogi" });
  }
  if (INDUSTRY.test(full)) {
    hits.push({ sector: "Przemysł", reason: "słowa kluczowe: przemysł" });
  }
  if (STRONG_INDUSTRY.test(full)) {
    hits.push({ sector: "Przemysł", reason: "dopasowanie szczegółowe: przemysł" });
  }

  const uniqueSectors = [...new Set(hits.map((h) => h.sector))];
  const reasons = hits.map((h) => h.reason);

  if (uniqueSectors.length === 0) {
    return { sector: "Inne", confidence: "niska", needsReview: true, reasons: ["brak dopasowania reguł"] };
  }

  if (uniqueSectors.length > 1) {
    const primary = uniqueSectors[0];
    return { sector: primary, confidence: "niska", needsReview: true, reasons };
  }

  const sector = uniqueSectors[0];
  const confidence: MatchConfidence = reasons.length >= 2 || cpvTypes.length > 0 ? "wysoka" : "średnia";
  return { sector, confidence, needsReview: confidence === "średnia", reasons };
}