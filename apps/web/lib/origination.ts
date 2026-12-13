export type TechKind = "pv" | "wind" | "bess";
export type TransactionMode = "sale" | "lease" | "both";
export type OwnerKind = "private" | "municipality" | "state_treasury" | "other";
export type ConditionStatus = "met" | "verify" | "blocked" | "unknown";
export type SiteCheckStatus = "planned" | "in_progress" | "completed" | "issue_found";
export type DealStage =
  | "signal_watch"
  | "parcel_screening"
  | "land_negotiation"
  | "grid_filing"
  | "offtake_structuring"
  | "on_hold"
  | "passed";

export interface DataFactRef {
  source: string;
  observedAt: string; // ISO date YYYY-MM-DD
  confidence: "verified" | "estimated" | "raw_signal";
  note?: string;
}

export interface SiteInvestigationItem {
  id: string;
  kind: "soil_geotech" | "water_table" | "environmental_field" | "access_grid_walk" | "other";
  label: string;
  status: SiteCheckStatus;
  performedAt?: string;
  note?: string;
}

export interface PillarAssessment {
  status: ConditionStatus;
  summary: string;
  facts: DataFactRef[];
}

export interface GminaSignal {
  teryt?: string;
  municipality: string;
  voivodeship: string;
  demandTrendScore: number; // 0-100 raw indicator from demand & investment signals
  gridPressureScore: number; // 0-100 raw indicator from GPZ/line/connection activity
  largeLoadSignals: string[]; // e.g. data centers, industry, district heating, industrial zones
  recentTenderCount: number;
  updatedAt: string;
}

export interface ParcelCandidate {
  id: string;
  teryt?: string;
  municipality: string;
  voivodeship: string;
  cadastralId?: string; // numer / obręb działki jeśli znany
  areaHa?: number;
  soilClass?: string;
  transactionMode: TransactionMode;
  ownerKind: OwnerKind;
  askingPricePln?: number;
  leaseRatePlnHaYear?: number;
  techFit: Record<TechKind, ConditionStatus>;
  siteChecks: SiteInvestigationItem[];
  sourceUrl?: string;
  fact: DataFactRef;
}

export interface GridMilestone {
  id: string;
  label: string;
  dueDate?: string;
  completed: boolean;
  note?: string;
}

export interface GridConnectionProfile {
  id: string;
  substationName?: string; // np. GPZ / stacja
  operator?: "OSD" | "OSP" | "other";
  direction: "generation" | "offtake" | "bidirectional";
  queueRisk: ConditionStatus;
  milestones: GridMilestone[];
  fact: DataFactRef;
}

export interface OfftakeOption {
  channel: "cpps_direct_line" | "auction_res" | "capacity_market" | "merchant_balancing";
  label: string;
  counterpartiesNearby: string[];
  summary: string;
}

export interface OfftakeRevenueProfile {
  id: string;
  tech: TechKind;
  curtailmentRisk: ConditionStatus;
  storageColocationHelpful?: boolean;
  options: OfftakeOption[];
  fact: DataFactRef;
}

export interface InvestmentDeal {
  id: string;
  title: string;
  tech: TechKind;
  stage: DealStage;
  gmina: GminaSignal;
  parcel?: ParcelCandidate;
  grid: GridConnectionProfile;
  offtake: OfftakeRevenueProfile;
  pillars: {
    land: PillarAssessment;
    permitting: PillarAssessment;
    grid: PillarAssessment;
    offtake: PillarAssessment;
  };
  userNotes: string;
  updatedAt: string;
}

export function normalizeGeoKey(municipality: string, voivodeship: string, teryt?: string): string {
  if (teryt && teryt.trim().length > 0) {
    return `teryt:${teryt.trim()}`;
  }
  const m = municipality.trim().toLowerCase();
  const v = voivodeship.trim().toLowerCase();
  return `${v}|${m}`;
}

export function filterDealsByTechAndStage(
  deals: InvestmentDeal[],
  opts: {
    tech?: TechKind | "all";
    stage?: DealStage | "all";
    voivodeship?: string;
    query?: string;
  }
): InvestmentDeal[] {
  const q = (opts.query ?? "").trim().toLowerCase();
  const woj = (opts.voivodeship ?? "").trim().toLowerCase();

  return deals.filter((deal) => {
    if (opts.tech && opts.tech !== "all" && deal.tech !== opts.tech) {
      return false;
    }
    if (opts.stage && opts.stage !== "all" && deal.stage !== opts.stage) {
      return false;
    }
    if (woj && woj !== "wszystkie" && deal.gmina.voivodeship.toLowerCase() !== woj) {
      return false;
    }
    if (q) {
      const checkLabels = (deal.parcel?.siteChecks ?? []).map((c) => c.label);
      const haystack = [
        deal.title,
        deal.gmina.municipality,
        deal.gmina.voivodeship,
        deal.gmina.teryt ?? "",
        deal.parcel?.cadastralId ?? "",
        deal.grid.substationName ?? "",
        deal.userNotes,
        ...deal.gmina.largeLoadSignals,
        ...checkLabels,
      ]
        .join(" ")
        .toLowerCase();
      if (!haystack.includes(q)) {
        return false;
      }
    }
    return true;
  });
}

export function getPendingMilestones(deal: InvestmentDeal): GridMilestone[] {
  return deal.grid.milestones.filter((m) => !m.completed);
}

export function getPendingSiteChecks(deal: InvestmentDeal): SiteInvestigationItem[] {
  return (deal.parcel?.siteChecks ?? []).filter((c) => c.status !== "completed");
}

export function getBlockedPillars(deal: InvestmentDeal): Array<"land" | "permitting" | "grid" | "offtake"> {
  const keys: Array<"land" | "permitting" | "grid" | "offtake"> = [
    "land",
    "permitting",
    "grid",
    "offtake",
  ];
  return keys.filter((k) => deal.pillars[k].status === "blocked");
}