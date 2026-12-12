// Wstępny trop lokalizacji (hipoteza), nie zweryfikowany fakt ani współrzędne GPS.
export type LocationGuess = {
  label: string;
  voivodeship: string;
  municipality: string;
  source: "tytuł" | "zamawiający" | "brak";
  estimated: true;
  verified: false;
};

const KNOWN_PLACES: Array<{
  match: RegExp;
  municipality: string;
  voivodeship: string;
}> = [
  { match: /^gliwic/i, municipality: "Gliwice", voivodeship: "śląskie" },
  { match: /^malechow/i, municipality: "Malechowo", voivodeship: "zachodniopomorskie" },
];

function extractVoivodeship(text: string): string | undefined {
  const m = text.match(/\b(?:woj\.|wojew[oó]dztw[oaie])\s+([a-ząćęłńóśźż-]+)/i);
  return m?.[1]?.trim().toLowerCase();
}

function enrichAdmin(label: string, fullText: string): { municipality: string; voivodeship: string } {
  const known = KNOWN_PLACES.find((entry) => entry.match.test(label));
  if (known) {
    return { municipality: known.municipality, voivodeship: known.voivodeship };
  }
  const explicitVoiv = extractVoivodeship(fullText);
  return {
    municipality: label,
    voivodeship: explicitVoiv ?? "nieokreślone",
  };
}

export function guessLocation(title: string, buyer = ""): LocationGuess {
  const combined = `${title} ${buyer}`;
  const fromTitle = title.match(/\b(?:w|we|na|okolice|rejon)\s+([A-ZĄĆĘŁŃÓŚŹŻ][a-ząćęłńóśźż-]+(?:\s+[A-ZĄĆĘŁŃÓŚŹŻ][a-ząćęłńóśźż-]+)?)/);
  if (fromTitle?.[1]) {
    const label = fromTitle[1].trim();
    const admin = enrichAdmin(label, combined);
    return { label, ...admin, source: "tytuł", estimated: true, verified: false };
  }

  const fromBuyer = buyer.match(/\b(?:Urząd\s+(?:Miasta|Gminy|Marszałkowski)\s+(?:w\s+|we\s+)?|Gmina\s+|Miasto\s+)([A-ZĄĆĘŁŃÓŚŹŻ][a-ząćęłńóśźż-]+(?:\s+[A-ZĄĆĘŁŃÓŚŹŻ][a-ząćęłńóśźż-]+)?)/i);
  if (fromBuyer?.[1]) {
    const label = fromBuyer[1].trim();
    const admin = enrichAdmin(label, combined);
    return { label, ...admin, source: "zamawiający", estimated: true, verified: false };
  }

  return {
    label: "nieokreślona",
    municipality: "nieokreślona",
    voivodeship: extractVoivodeship(combined) ?? "nieokreślone",
    source: "brak",
    estimated: true,
    verified: false,
  };
}