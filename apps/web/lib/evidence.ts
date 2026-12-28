import type { EvidenceItem } from "../types/evidence";

export const VOIV_EVIDENCE: Record<string, EvidenceItem[]> = {
  mazowieckie: [
    {
      title: "Krajowy Plan Rozwoju Sieci (KPDSE) — PSE",
      publisher: "PSE",
      publishedAt: "2024–2033",
      kind: "official_doc",
      url: "https://www.pse.pl/plan-rozwoju-sieci-przesylowej",
      summary: "Kierunki rozbudowy sieci 220/400 kV i bilansowania mocy w aglomeracji warszawskiej."
    },
    {
      title: "Aukcje rynku mocy — wyniki URE",
      publisher: "URE",
      publishedAt: "2025",
      kind: "official_doc",
      url: "https://www.ure.gov.pl/pl/energia-elektryczna/rynek-mocy",
      summary: "Oficjalne wyniki kontraktacji mocy (w tym magazynów energii BESS)."
    },
    {
      title: "Agregacja cen RDN (spread) — widok /pse",
      publisher: "GRID-ATLAS",
      publishedAt: "2026-12",
      kind: "api_feed",
      summary: "Bieżące wyliczenie spreadu na podstawie danych z endpointu /pse."
    }
  ]
};

export const DEFAULT_EVIDENCE: EvidenceItem[] = [
  {
    title: "Plan rozwoju sieci przesyłowej — PSE",
    publisher: "PSE",
    publishedAt: "2024–2033",
    kind: "official_doc",
    url: "https://www.pse.pl/plan-rozwoju-sieci-przesylowej",
    summary: "Oficjalne dokumenty planistyczne PSE. Wymagają weryfikacji lokalnej w OSD."
  },
  {
    title: "Wyliczenie modelowe GRID-ATLAS",
    publisher: "GRID-ATLAS",
    publishedAt: "2026-12",
    kind: "model_calc",
    summary: "Wstępny scoring lokalizacji — przed inwestycją zweryfikuj warunki przyłączenia u OSD."
  }
];
