import { VOIVODESHIPS_PL } from "./voivodeships";

export type CanonicalVoivodeship =
  (typeof VOIVODESHIPS_PL)[keyof typeof VOIVODESHIPS_PL] | "nieokreślone";

const CANONICAL_SET = new Set<string>([
  ...Object.values(VOIVODESHIPS_PL),
  "nieokreślone",
]);

const BUYER_CITY_TO_VOIV: Array<[RegExp, string]> = [
  [/\bbiałymstok(?:u|a|em)?\b/i, "podlaskie"],
  [/\belbląg(?:u|a|iem)?\b|\belbląski(?:e|a|ch)?\b/i, "warmińsko-mazurskie"],
  [/\bsieradz(?:a|u|em)?\b/i, "łódzkie"],
  [/\bpuck(?:a|u|iem)?\b/i, "pomorskie"],
  [/\bkatowic(?:ach|e|om)?\b/i, "śląskie"],
];

const ADJECTIVE_TO_VOIV: Array<[RegExp, string]> = [
  [/\bpodlask(?:i|a|ie|ego|im|ich)\b/i, "podlaskie"],
  [/\bśląsk(?:i|a|ie|ego|im|ich)\b/i, "śląskie"],
  [/\bmazowieck(?:i|a|ie|ego|im|ich)\b/i, "mazowieckie"],
  [/\bpomorsk(?:i|a|ie|ego|im|ich)\b/i, "pomorskie"],
  [/\błódzk(?:i|a|ie|ego|im|ich)\b/i, "łódzkie"],
  [/\bwielkopolsk(?:i|a|ie|ego|im|ich)\b/i, "wielkopolskie"],
  [/\bpodkarpack(?:i|a|ie|ego|im|ich)\b/i, "podkarpackie"],
  [/\bmałopolsk(?:i|a|ie|ego|im|ich)\b/i, "małopolskie"],
  [/\blubusk(?:i|a|ie|ego|im|ich)\b/i, "lubuskie"],
  [/\bkujawsko-pomorsk(?:i|a|ie|ego|im|ich)\b/i, "kujawsko-pomorskie"],
  [/\bświętokrzysk(?:i|a|ie|ego|im|ich)\b/i, "świętokrzyskie"],
  [/\bopolsk(?:i|a|ie|ego|im|ich)\b/i, "opolskie"],
  [/\blubelsk(?:i|a|ie|ego|im|ich)\b/i, "lubelskie"],
  [/\bzachodniopomorsk(?:i|a|ie|ego|im|ich)\b/i, "zachodniopomorskie"],
  [/\bwarmińsko-mazursk(?:i|a|ie|ego|im|ich)\b/i, "warmińsko-mazurskie"],
  [/\bdolnośląsk(?:i|a|ie|ego|im|ich)\b/i, "dolnośląskie"],
];

export function sanitizeVoivodeship(raw: string | null | undefined): {
  voivodeship: CanonicalVoivodeship;
  wasCorrupted: boolean;
} {
  const cleaned = (raw ?? "").trim().toLowerCase();
  if (CANONICAL_SET.has(cleaned)) {
    return { voivodeship: cleaned as CanonicalVoivodeship, wasCorrupted: false };
  }
  return { voivodeship: "nieokreślone", wasCorrupted: cleaned.length > 0 };
}

export function inferVoivodeshipFromBuyer(buyer: string | null | undefined): {
  voivodeship: CanonicalVoivodeship | null;
  source: "buyer_city" | "buyer_adj" | "osd_national" | null;
} {
  const text = (buyer ?? "").trim();
  if (!text) return { voivodeship: null, source: null };

  if (/\b(energa-operator|enea|pkp polskie linie kolejowe|pse)\b/i.test(text)) {
    return { voivodeship: "nieokreślone", source: "osd_national" };
  }
  for (const [re, voiv] of BUYER_CITY_TO_VOIV) {
    if (re.test(text)) return { voivodeship: voiv as CanonicalVoivodeship, source: "buyer_city" };
  }
  for (const [re, voiv] of ADJECTIVE_TO_VOIV) {
    if (re.test(text)) return { voivodeship: voiv as CanonicalVoivodeship, source: "buyer_adj" };
  }
  return { voivodeship: null, source: null };
}



export type LocationAuditScope = "regional" | "osd_national" | "unknown";

export type NoticeLocationAudit = {
  voivodeship: CanonicalVoivodeship;
  location_source: "direct" | "buyer_adj" | "buyer_city" | "osd_national" | "none";
  scope: LocationAuditScope;
  needs_review: boolean;
  was_corrupted: boolean;
};

export function resolveNoticeLocationAudit(
  rawVoivodeship: string | null | undefined,
  buyer: string | null | undefined
): NoticeLocationAudit {
  const san = sanitizeVoivodeship(rawVoivodeship);

  if (san.voivodeship !== "nieokreślone" && !san.wasCorrupted) {
    return {
      voivodeship: san.voivodeship,
      location_source: "direct",
      scope: "regional",
      needs_review: false,
      was_corrupted: false,
    };
  }

  const inf = inferVoivodeshipFromBuyer(buyer);

  if (inf.source === "osd_national") {
    return {
      voivodeship: "nieokreślone",
      location_source: "osd_national",
      scope: "osd_national",
      needs_review: true,
      was_corrupted: san.wasCorrupted,
    };
  }

  if (inf.voivodeship && inf.voivodeship !== "nieokreślone" && inf.source) {
    return {
      voivodeship: inf.voivodeship,
      location_source: inf.source,
      scope: "regional",
      needs_review: true,
      was_corrupted: san.wasCorrupted,
    };
  }

  return {
    voivodeship: "nieokreślone",
    location_source: "none",
    scope: "unknown",
    needs_review: true,
    was_corrupted: san.wasCorrupted,
  };
}
