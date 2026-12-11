// Dopasowanie automatyczne (hipoteza), nie zweryfikowany fakt.
const ENERGY = /energ|elektr|fotowolt|słonecz|\bPV\b|\bOZE\b|\bGPZ\b|\bkV\b|biometan|biogaz|kogenerac|ciepłown|transformator/i;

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
  return ENERGY.test(full);
}

export function types(codes: string[]): string[] {
  const found = TYPES.filter(([prefix]) => codes.some((c) => c.startsWith(prefix)));
  return [...new Set(found.map(([, name]) => name))];
}