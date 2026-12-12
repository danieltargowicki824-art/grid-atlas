// Wstępny trop lokalizacji (hipoteza), nie zweryfikowany fakt ani współrzędne GPS.
export type LocationGuess = {
  label: string;
  source: "tytuł" | "zamawiający" | "brak";
  estimated: true;
  verified: false;
};

export function guessLocation(title: string, buyer = ""): LocationGuess {
  const fromTitle = title.match(/\b(?:w|we|na|okolice|rejon)\s+([A-ZĄĆĘŁŃÓŚŹŻ][a-ząćęłńóśźż-]+(?:\s+[A-ZĄĆĘŁŃÓŚŹŻ][a-ząćęłńóśźż-]+)?)/);
  if (fromTitle?.[1]) {
    return { label: fromTitle[1].trim(), source: "tytuł", estimated: true, verified: false };
  }

  const fromBuyer = buyer.match(/\b(?:Urząd\s+(?:Miasta|Gminy|Marszałkowski)\s+(?:w\s+|we\s+)?|Gmina\s+|Miasto\s+)([A-ZĄĆĘŁŃÓŚŹŻ][a-ząćęłńóśźż-]+(?:\s+[A-ZĄĆĘŁŃÓŚŹŻ][a-ząćęłńóśźż-]+)?)/i);
  if (fromBuyer?.[1]) {
    return { label: fromBuyer[1].trim(), source: "zamawiający", estimated: true, verified: false };
  }

  return { label: "nieokreślona", source: "brak", estimated: true, verified: false };
}