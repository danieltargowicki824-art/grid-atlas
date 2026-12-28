import { loadHistory } from "../../lib/db";
import { getNotices } from "../../lib/ted";
import { coordsFor } from "../../lib/coords";
import { guessLocation, isNationalBuyer } from "../../lib/location";
import { matchesRegion } from "../../lib/search";
import { latestVersions } from "../../lib/versions";
import { deadlineLabel, isActive } from "../../lib/deadline";
import { shortTitle } from "../../lib/classify";
import { lastDays, loadRows, summarize } from "../../lib/pse";
import { buildGridPredictSignal, scoreTenderForGridPredict, type GridPredictSignal } from "../../lib/grid-predict";
import PlMap, { type MapPoint } from "./map";
import { GridShell } from "../../components/GridShell";

export const dynamic = "force-dynamic";
const DEMO = process.env.DEMO_MODE !== "0";

type Params = {
  woj?: string | string[];
  gmina?: string | string[];
  bucket?: string | string[];
};

const first = (value?: string | string[]) => (Array.isArray(value) ? value[0] : value) ?? "";

export default async function Mapa({ searchParams }: { searchParams: Promise<Params> }) {
  const params = await searchParams;
  const woj = first(params.woj).trim();
  const gmina = first(params.gmina).trim();
  const rawBucket = first(params.bucket).trim();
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
  let failed = false;
  let open: ReturnType<typeof latestVersions> = [];
  let source: Awaited<ReturnType<typeof loadHistory>> | Awaited<ReturnType<typeof getNotices>> = [];
  try {
    source = loadHistory();
  } catch (err) {
    console.error("[mapa] loadHistory failed:", err);
  }
  if (source.length === 0) {
    try {
      source = await getNotices();
    } catch (err) {
      console.error("[mapa] getNotices fallback failed:", err);
      failed = true;
    }
  }
  if (!failed) {
    open = latestVersions(source)
      .filter((n) => isActive(n, today))
      .filter((n) => matchesRegion(guessLocation(n.title, n.buyer), { voivodeship: woj, municipality: gmina }))
      .filter((n) => !bucket || scoreTenderForGridPredict(n.title, n.buyer, predictSignal).matchedBucket === bucket);
  }
  const mapaHref = (nextBucket: string) => {
    const qs = new URLSearchParams();
    if (woj) qs.set("woj", woj);
    if (gmina) qs.set("gmina", gmina);
    if (nextBucket) qs.set("bucket", nextBucket);
    const query = qs.toString();
    return query ? `/mapa?${query}` : "/mapa";
  };
  const byCity = new Map<string, MapPoint>();
  const noPlace: typeof open = [];
  const nationalNoPlace: typeof open = [];
  for (const n of open) {
    const city = guessLocation(n.title, n.buyer).municipality;
    const xy = coordsFor(city);
    if (!xy) {
      if (isNationalBuyer(n.buyer, n.title)) nationalNoPlace.push(n);
      else noPlace.push(n);
      continue;
    }
    const predict = scoreTenderForGridPredict(n.title, n.buyer, predictSignal);
    const point = byCity.get(city) ?? { name: city, lat: xy[0], lon: xy[1], items: [] };
    point.items.push({
      title: shortTitle(n.title),
      url: n.url,
      deadline: deadlineLabel(n.deadlines, today, n.kind ?? "", n.deadlineType ?? ""),
      score: predict.score,
      matchedBucket: predict.matchedBucket,
    });
    byCity.set(city, point);
  }
  const points = [...byCity.values()].map((pt) => ({
    ...pt,
    items: [...pt.items].sort((a, b) => (b.score ?? 0) - (a.score ?? 0)),
  }));
  return (
    <GridShell
      active="mapa"
      demo={DEMO}
      left={
        <div>
          <h2>Koszyki i lokalizacje</h2>
          <div style={{ display: "grid", gap: 6, marginBottom: 12 }}>
            <a
              href={mapaHref(bucket === "BESS_OZE" ? "" : "BESS_OZE")}
              style={{
                padding: "8px 10px",
                borderRadius: 8,
                border: "1px solid #295c8a",
                background: bucket === "BESS_OZE" ? "#16324f" : "#0e1520",
                color: "#e6edf3",
                textDecoration: "none",
                fontSize: 13,
              }}
            >
              {bucket === "BESS_OZE" ? "Koszyk: BESS_OZE (resetuj)" : "Koszyk BESS_OZE"}
            </a>
            <a
              href={mapaHref(bucket === "HV_GRID" ? "" : "HV_GRID")}
              style={{
                padding: "8px 10px",
                borderRadius: 8,
                border: "1px solid #295c8a",
                background: bucket === "HV_GRID" ? "#16324f" : "#0e1520",
                color: "#e6edf3",
                textDecoration: "none",
                fontSize: 13,
              }}
            >
              {bucket === "HV_GRID" ? "Koszyk: HV_GRID (resetuj)" : "Koszyk HV_GRID"}
            </a>
          </div>
          <div style={{ display: "flex", gap: 8, flexWrap: "wrap", fontSize: 12, marginBottom: 12 }}>
            <a href="/" style={{ color: "#67c3ff" }}>&larr; Strona g&#322;&oacute;wna</a>
            {!DEMO && <a href="/projekty" style={{ color: "#9fb0c3" }}>&larr; Projekty</a>}
            {!DEMO && <a href="/pse" style={{ color: "#9fb0c3" }}>KSE / PSE</a>}
          </div>
          <div style={{ display: "grid", gap: 6, maxHeight: 420, overflowY: "auto" }}>
            {points.slice(0, 25).map((pt) => (
              <div
                key={pt.name}
                style={{
                  padding: "7px 9px",
                  borderRadius: 7,
                  border: "1px solid #223044",
                  background: "#0d1420",
                  fontSize: 12,
                }}
              >
                <div style={{ fontWeight: 700 }}>{pt.name}</div>
                <div style={{ color: "#8da2b8" }}>Ogłoszeń: {pt.items.length}</div>
              </div>
            ))}
          </div>
        </div>
      }
      center={
        <div>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "baseline", flexWrap: "wrap", gap: 8, marginBottom: 8 }}>
            <h1 style={{ margin: 0, fontSize: 20 }}>GRID MAP &mdash; Polska</h1>
            <span style={{ fontSize: 12, color: "#8da2b8" }}>
              {woj || gmina ? `Filtr: ${[woj, gmina].filter(Boolean).join(" / ")}` : "Wszystkie regiony"}
            </span>
          </div>
          {failed && <p style={{ color: "#f87171" }}>Nie uda&#322;o si&#281; wczyta&#263; historii og&#322;osze&#324;.</p>}
          <div style={{ display: "flex", gap: 12, flexWrap: "wrap", fontSize: 12, color: "#9fb0c3", marginBottom: 8 }}>
  <span><strong style={{ color: "#34d399" }}>●</strong> &ge; 70 pkt</span>
  <span><strong style={{ color: "#f59e0b" }}>●</strong> 40–69 pkt</span>
  <span><strong style={{ color: "#67c3ff" }}>●</strong> &lt; 40 pkt</span>
</div>
<div className="ga-map-wrap"><PlMap points={points} /></div>
        </div>
      }
      right={
        <div>
          <h2>GRID PREDICT</h2>
          <div style={{ fontSize: 14, fontWeight: 700, color: "#58d68d", marginBottom: 4 }}>
            {predictSignal.focus} ({predictSignal.label})
          </div>
          <p style={{ fontSize: 12, color: "#cbd5e1", marginTop: 0 }}>
            {predictSignal.rationale}
            {pseStatus === "stale_window" && (
              <span>{" "}Brak wpisów pse_load w oknie {pseWindow[pseWindow.length - 1]}..{pseWindow[0]} (ostatni dzień w bazie: {pseLatestDay}).</span>
            )}
            {pseStatus === "empty" && (
              <span>{" "}Brak jakichkolwiek wpisów pse_load w bazie (0 rekordów).</span>
            )}
            {pseStatus === "error" && (
              <span>{" "}Błąd odczytu tabeli pse_load.</span>
            )}
          </p>
          <div style={{ borderTop: "1px solid #223044", paddingTop: 10, marginTop: 10, fontSize: 12, color: "#9fb0c3" }}>
            <div>Ogólnopolskie / sieciowe: <strong>{nationalNoPlace.length}</strong></div>
            <div style={{ marginTop: 4 }}>Poza map&#261; (brak lokalizacji): <strong>{noPlace.length}</strong></div>
            <div style={{ marginTop: 6 }}>Aktywny koszyk: <strong>{bucket || "wszystkie"}</strong></div>
          </div>
        </div>
      }
      kpis={[
        { label: "Lokalizacje na mapie", value: String(points.length) },
        { label: "Aktywne ogłoszenia", value: String(open.length), accent: "#67c3ff" },
        { label: "Ogólnopolskie", value: String(nationalNoPlace.length), accent: "#94a3b8" },
        { label: "Poza mapą", value: String(noPlace.length), accent: noPlace.length > 0 ? "#f59e0b" : "#58d68d" },
      ]}
    />
  );
}


