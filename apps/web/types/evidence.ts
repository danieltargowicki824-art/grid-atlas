export type EvidencePublisher =
  | "PSE"
  | "URE"
  | "OSD"
  | "Gmina/MPZP"
  | "BZP/TED"
  | "GRID-ATLAS";

export type EvidenceKind = "official_doc" | "api_feed" | "model_calc";

export interface EvidenceItem {
  title: string;
  publisher: EvidencePublisher;
  publishedAt: string; // YYYY-MM-DD lub zakres
  kind: EvidenceKind;
  url?: string;
  summary: string;
}
