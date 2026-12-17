import type { DaySummary } from "./pse";

export type GridSignalFocus = "BESS_OZE" | "HV_GRID" | "BALANCED";

export type GridPredictSignal = {
  focus: GridSignalFocus;
  label: string;
  avgSpreadMw: number;
  maxPeakMw: number;
  maxWindMw: number;
  maxPvMw: number;
  rationale: string;
};

const BESS_OZE_RE = /\b(bess|magazyn\w*\s+energi|fotowolta|\bpv\b|\boze\b|odnawialn\w*\s+[zź]r[oó]d|akumulator\w*)\b/i;
const HV_GRID_RE = /\b(110|220|400)\s*kv\b|\bgpz\b|stacj[aei]\s+transformatorow|lini[aei]\s+(napowietrzn|kablow|wn)\b|skablowani/i;

export function buildGridPredictSignal(summaries: DaySummary[]): GridPredictSignal {
  if (summaries.length === 0) {
    return {
      focus: "BALANCED",
      label: "Brak danych KSE",
      avgSpreadMw: 0,
      maxPeakMw: 0,
      maxWindMw: 0,
      maxPvMw: 0,
      rationale: "Brak dobowych podsumowań pse_load — tryb neutralny.",
    };
  }

  const spreads = summaries.map((d) => Math.max(0, d.peak - d.min));
  const avgSpreadMw = spreads.reduce((a, b) => a + b, 0) / spreads.length;
  const maxPeakMw = Math.max(...summaries.map((d) => d.peak));
  const maxWindMw = Math.max(...summaries.map((d) => d.maxWind));
  const maxPvMw = Math.max(...summaries.map((d) => d.maxPv));

  const bessScore = (avgSpreadMw >= 5500 ? 1 : 0) + (maxWindMw + maxPvMw >= 6000 ? 1 : 0);
  const hvScore = (maxPeakMw >= 22000 ? 1 : 0) + (avgSpreadMw >= 5000 ? 1 : 0);

  if (bessScore > hvScore) {
    return {
      focus: "BESS_OZE",
      label: "Priorytet: BESS / OZE / elastyczność",
      avgSpreadMw,
      maxPeakMw,
      maxWindMw,
      maxPvMw,
      rationale: `Średnia amplituda dobowa ${Math.round(avgSpreadMw)} MW oraz maks. OZE (wiatr ${Math.round(maxWindMw)} MW, PV ${Math.round(maxPvMw)} MW).`,
    };
  }

  if (hvScore > bessScore) {
    return {
      focus: "HV_GRID",
      label: "Priorytet: sieci WN / 110 kV / GPZ",
      avgSpreadMw,
      maxPeakMw,
      maxWindMw,
      maxPvMw,
      rationale: `Szczyt zapotrzebowania ${Math.round(maxPeakMw)} MW oraz średnia amplituda ${Math.round(avgSpreadMw)} MW.`,
    };
  }

  return {
    focus: "BALANCED",
    label: "Priorytet mieszany: BESS/OZE oraz sieci WN",
    avgSpreadMw,
    maxPeakMw,
    maxWindMw,
    maxPvMw,
    rationale: `Zrównoważone sygnały: szczyt ${Math.round(maxPeakMw)} MW, amplituda ${Math.round(avgSpreadMw)} MW, OZE maks. ${Math.round(Math.max(maxWindMw, maxPvMw))} MW.`,
  };
}

export function scoreTenderForGridPredict(
  title: string,
  buyer: string,
  signal: GridPredictSignal
): { score: number; matchedBucket: "BESS_OZE" | "HV_GRID" | "OTHER" } {
  const text = `${title} ${buyer}`;
  const isBess = BESS_OZE_RE.test(text);
  const isHv = HV_GRID_RE.test(text);

  if (isBess && !isHv) {
    const bonus = signal.focus === "BESS_OZE" ? 30 : signal.focus === "BALANCED" ? 15 : 5;
    return { score: 50 + bonus, matchedBucket: "BESS_OZE" };
  }

  if (isHv && !isBess) {
    const bonus = signal.focus === "HV_GRID" ? 30 : signal.focus === "BALANCED" ? 15 : 5;
    return { score: 50 + bonus, matchedBucket: "HV_GRID" };
  }

  if (isBess && isHv) {
    return { score: 85, matchedBucket: signal.focus === "HV_GRID" ? "HV_GRID" : "BESS_OZE" };
  }

  return { score: 10, matchedBucket: "OTHER" };
}