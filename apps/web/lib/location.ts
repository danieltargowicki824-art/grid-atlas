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

const VOIVODESHIP_STEMS: Array<{ stem: string; canonical: string }> = [
  { stem: "dolnoslask", canonical: "dolnośląskie" },
  { stem: "kujawskopomorsk", canonical: "kujawsko-pomorskie" },
  { stem: "lubelsk", canonical: "lubelskie" },
  { stem: "lubusk", canonical: "lubuskie" },
  { stem: "lodzk", canonical: "łódzkie" },
  { stem: "malopolsk", canonical: "małopolskie" },
  { stem: "mazowieck", canonical: "mazowieckie" },
  { stem: "opolsk", canonical: "opolskie" },
  { stem: "podkarpack", canonical: "podkarpackie" },
  { stem: "podlask", canonical: "podlaskie" },
  { stem: "pomorsk", canonical: "pomorskie" },
  { stem: "slask", canonical: "śląskie" },
  { stem: "swietokrzysk", canonical: "świętokrzyskie" },
  { stem: "warminskomazursk", canonical: "warmińsko-mazurskie" },
  { stem: "wielkopolsk", canonical: "wielkopolskie" },
  { stem: "zachodniopomorsk", canonical: "zachodniopomorskie" },
];

function foldPolish(value: string): string {
  return value
    .toLowerCase()
    .replaceAll("ą", "a")
    .replaceAll("ć", "c")
    .replaceAll("ę", "e")
    .replaceAll("ł", "l")
    .replaceAll("ń", "n")
    .replaceAll("ó", "o")
    .replaceAll("ś", "s")
    .replaceAll("ź", "z")
    .replaceAll("ż", "z")
    .replace(/[^a-z]+/g, "");
}

function normalizeVoivodeship(raw: string): string {
  const folded = foldPolish(raw);
  const found = VOIVODESHIP_STEMS.find((item) => folded.startsWith(item.stem));
  return found ? found.canonical : raw.trim().toLowerCase();
}

function normalizeMunicipality(raw: string): string {
  const trimmed = raw.trim();
  if (trimmed.includes(" ")) return trimmed;
  if (/ie$/i.test(trimmed)) return trimmed.replace(/ie$/i, "o");
  if (/ach$/i.test(trimmed)) return trimmed.replace(/ach$/i, "e");
  return trimmed;
}

function extractVoivodeship(text: string): string | undefined {
  const m = text.match(/\b(?:woj\.|wojew[oó]dztw[oaie])\s+([a-ząćęłńóśźż-]+(?:\s+[a-ząćęłńóśźż-]+)?)/i);
  if (!m?.[1]) return undefined;
  return normalizeVoivodeship(m[1]);
}

function enrichAdmin(label: string, fullText: string): { municipality: string; voivodeship: string } {
  const known = KNOWN_PLACES.find((entry) => entry.match.test(label));
  if (known) {
    return { municipality: known.municipality, voivodeship: known.voivodeship };
  }
  const explicitVoiv = extractVoivodeship(fullText);
  return {
    municipality: normalizeMunicipality(label),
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