import { lastDays, loadRows, summarize, type DaySummary } from "./pse";

export type PseWindowStatus = "ok" | "stale_window" | "empty" | "error";

export interface PseWindowResult {
  status: PseWindowStatus;
  windowDays: string[];
  latestDay: string | null;
  summaries: DaySummary[];
}

function sortSummariesDesc(summaries: DaySummary[]): DaySummary[] {
  return [...summaries].sort((a, b) => String(b.day ?? "").localeCompare(String(a.day ?? "")));
}

export function resolvePseWindow(today: string, days = 7, fallbackDays = 60): PseWindowResult {
  const windowDays = lastDays(today, days);
  try {
    const windowRows = loadRows(windowDays);
    const summaries = sortSummariesDesc(summarize(windowRows));
    if (summaries.length > 0) {
      return {
        status: "ok",
        windowDays,
        latestDay: summaries[0]?.day ?? null,
        summaries,
      };
    }

    const recentRows = loadRows(lastDays(today, fallbackDays));
    const recentSummaries = sortSummariesDesc(summarize(recentRows));
    const latestDay = recentSummaries[0]?.day ?? null;
    return {
      status: latestDay ? "stale_window" : "empty",
      windowDays,
      latestDay,
      summaries: [],
    };
  } catch {
    return {
      status: "error",
      windowDays,
      latestDay: null,
      summaries: [],
    };
  }
}

