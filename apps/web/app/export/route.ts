import { classifyInvestment, isEnergy, shortTitle, types } from "../../lib/classify";
import { guessLocation } from "../../lib/location";
import { resolveNoticeLocationAudit } from "../../lib/location-guards";
import { toCsv } from "../../lib/csv";
import { deadlineLabel, isActive, onlyOpen } from "../../lib/deadline";
import { matches, matchesRegion } from "../../lib/search";
import { newestDate } from "../../lib/fresh";
import { loadHistory, saveHistory, unreadIds } from "../../lib/db";
import { latestVersions } from "../../lib/versions";
import { getNotices } from "../../lib/ted";
import { lastDays, loadRows, summarize } from "../../lib/pse";
import { buildGridPredictSignal, scoreTenderForGridPredict, type GridPredictSignal } from "../../lib/grid-predict";

export const dynamic = "force-dynamic";

function neutralizeCsvCell(value: unknown): string {
  const raw = String(value ?? "").replace(/\r?\n/g, " ");
  return /^[=+\-@\t\r]/.test(raw) ? `'${raw}` : raw;
}
export async function GET(request: Request) {
  const params = new URL(request.url).searchParams;
  const q = (params.get("q") ?? "").trim();
  const type = params.get("type") ?? "";
  const woj = (params.get("woj") ?? "").trim();
  const gmina = (params.get("gmina") ?? "").trim();
  const rawBucket = (params.get("bucket") ?? "").trim();
  const bucket = rawBucket === "BESS_OZE" || rawBucket === "HV_GRID" ? rawBucket : "";
  const today = new Date().toLocaleDateString("sv-SE", { timeZone: "Europe/Warsaw" });
  let predictSignal: GridPredictSignal = buildGridPredictSignal([]);
  let pseStatus: "ok" | "stale_window" | "empty" | "error" = "empty";
  let pseLatestDay: string | null = null;
  const pseWindow = lastDays(today, 7);
  try {
    const windowRows = loadRows(pseWindow);
    const summaries = summarize(windowRows);
    if (summaries.length > 0) {
      predictSignal = buildGridPredictSignal(summaries);
      const sortedSummaries = [...summaries].sort((a, b) => String(b.day ?? "").localeCompare(String(a.day ?? "")));
      pseLatestDay = sortedSummaries[0]?.day ?? null;
      pseStatus = "ok";
    } else {
      const recentRows = loadRows(lastDays(today, 60));
      const recentSummaries = summarize(recentRows);
      const sortedRecent = [...recentSummaries].sort((a, b) => String(b.day ?? "").localeCompare(String(a.day ?? "")));
      pseLatestDay = sortedRecent[0]?.day ?? null;
      pseStatus = pseLatestDay ? "stale_window" : "empty";
    }
  } catch (error) {
    console.error(error);
    pseStatus = "error";
  }

  let notices;
  try {
    notices = await getNotices();
  } catch (error) {
    console.error(error);
    return new Response("Nie udało się pobrać danych z TED.", { status: 502 });
  }

  const view = params.get("open") ?? "";
  const useHistory = view === "3" || view === "4";
  let historySaved = false;
  if (useHistory) {
    try {
      saveHistory(notices, new Date().toISOString());
      historySaved = true;
    } catch (error) {
      console.error(error);
    }
  }
  const unread = historySaved && view === "4" ? unreadIds() : new Set<string>();
  const pool = latestVersions(useHistory && historySaved ? loadHistory() : notices);
  const matched = pool.filter(
    (n) =>
      matches(`${n.title} ${n.buyer} ${n.id}`, types(n.codes), q, type) &&
      matchesRegion(guessLocation(n.title, n.buyer), { voivodeship: woj, municipality: gmina }) &&
      (!bucket || scoreTenderForGridPredict(n.title, n.buyer, predictSignal).matchedBucket === bucket)
  );
  const found =
    view === "1"
      ? onlyOpen(matched, today)
      : view === "2"
        ? matched.filter((n) => n.date === newestDate(notices))
        : view === "4"
          ? matched.filter((n) => unread.has(n.id))
          : view === "5"
            ? matched.filter((n) => isActive(n, today))
            : matched;

  const header = [
    "Numer TED",
    "Opublikowano",
    "Termin ofert",
    "Zamawiający",
    "Tytuł",
    "Rodzaj (wg CPV)",
    "Sektor (automatycznie)",
    "Pewność dopasowania",
    "Do sprawdzenia",
    "Trop lokalizacji (szacowany, do weryfikacji)",
    "Źródło tropu lokalizacji",
    "Województwo (szacowane)",
    "Gmina (szacowana)",
    "Energetyka (automatycznie)",
    "Wynik GRID PREDICT",
    "Koszyk GRID PREDICT",
    "Link",
    "Źródło",
    "Pobrano",
    "?r?d?o audytu lokalizacji",
    "Zakres lokalizacji",
    "Wymaga weryfikacji lokalizacji",
    "PSE najnowszy dzie??",
    "lookupStatuses"];
  const rows = found.map((n) => {
    const cls = classifyInvestment(n.title, n.codes);
    const loc = guessLocation(n.title, n.buyer);
    const audit = resolveNoticeLocationAudit(loc.voivodeship, n.buyer);
    const predict = scoreTenderForGridPredict(n.title, n.buyer, predictSignal);
    return [
      String(n.id ?? ""),
      String(n.date ?? ""),
      String(deadlineLabel(n.deadlines, today, n.kind, n.deadlineType).replace(/^Termin (ofert|wniosk?w):? /, "")),
      String(n.buyer ?? ""),
      String(shortTitle(n.title)),
      types(n.codes).join(", "),
      String(cls.sector ?? ""),
      String(cls.confidence ?? ""),
      cls.needsReview ? "tak" : "nie",
      String(loc.label ?? ""),
      String(loc.source ?? ""),
      String(audit.voivodeship ?? ""),
      String(loc.municipality ?? ""),
      isEnergy(Array.isArray(n.codes) ? n.codes.join(" ") : String(n.codes ?? "")) ? "tak" : "nie",
      String(predict.score ?? ""),
      String(predict.matchedBucket ?? ""),
      String(n.url ?? ""),
      "TED",
      new Date().toISOString(),
      audit.location_source,
      audit.scope,
      audit.needs_review ? "tak" : "nie",
      String(pseLatestDay ?? ""),
      `OSD/PSE=${pseStatus}|LOC=${audit.location_source}|REVIEW=${audit.needs_review ? "tak" : "nie"}`,
    ];
  });

  const pseWindowLabel = pseWindow.length ? `${pseWindow[pseWindow.length - 1]}..${pseWindow[0]}` : "";
  if (rows.some((r) => r.length !== header.length)) {
  throw new Error(`CSV column mismatch: header=${header.length}`);
}
return new Response(toCsv([header, ...rows]), {
    headers: {
      "X-Grid-Pse-Status": pseStatus,
      "X-Grid-Pse-Window": pseWindowLabel,
      "X-Grid-Pse-Latest-Day": pseLatestDay ?? "",
      "X-Grid-Audit-Policy": "direct-verified-separate-from-inferred-and-osd",
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename="grid-atlas-przetargi-${today}.csv"`,
    },
  });
}