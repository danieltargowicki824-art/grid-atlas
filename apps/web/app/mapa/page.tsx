import { loadHistory } from "../../lib/db";
import { coordsFor } from "../../lib/coords";
import { guessLocation } from "../../lib/location";
import { matchesRegion } from "../../lib/search";
import { latestVersions } from "../../lib/versions";
import { deadlineLabel, isActive } from "../../lib/deadline";
import { shortTitle } from "../../lib/classify";
import { lastDays, loadRows, summarize } from "../../lib/pse";
import { buildGridPredictSignal, scoreTenderForGridPredict, type GridPredictSignal } from "../../lib/grid-predict";
import PlMap, { type MapPoint } from "./map";

export const dynamic = "force-dynamic";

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
  try {
    predictSignal = buildGridPredictSignal(summarize(loadRows(lastDays(today, 7))));
  } catch (error) {
    console.error(error);
  }
  let failed = false;
  let open: ReturnType<typeof latestVersions> = [];
  try {
    open = latestVersions(loadHistory())
      .filter((n) => isActive(n, today))
      .filter((n) => matchesRegion(guessLocation(n.title, n.buyer), { voivodeship: woj, municipality: gmina }))
      .filter((n) => !bucket || scoreTenderForGridPredict(n.title, n.buyer, predictSignal).matchedBucket === bucket);
  } catch {
    failed = true;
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
  for (const n of open) {
    const city = guessLocation(n.title, n.buyer).municipality;
    const xy = coordsFor(city);
    if (!xy) {
      noPlace.push(n);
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
    <main>
      <div style={{ display: "flex", gap: 12, alignItems: "center", flexWrap: "wrap", marginBottom: 8 }}>
        <a href="/projekty">← Projekty</a>
        <a href="/">← Przetargi</a>
        <a href="/pse">KSE / PSE</a>
        <strong>GRID PREDICT: {predictSignal.focus} ({predictSignal.label})</strong>
        <span>{predictSignal.rationale}</span>
        <a href={mapaHref(bucket === "BESS_OZE" ? "" : "BESS_OZE")}>
          {bucket === "BESS_OZE" ? "Koszyk: BESS_OZE (resetuj)" : "Koszyk BESS_OZE"}
        </a>
        <a href={mapaHref(bucket === "HV_GRID" ? "" : "HV_GRID")}>
          {bucket === "HV_GRID" ? "Koszyk: HV_GRID (resetuj)" : "Koszyk HV_GRID"}
        </a>
        <a href={mapaHref(bucket === "BESS_OZE" ? "" : "BESS_OZE")}>
          {bucket === "BESS_OZE" ? "Koszyk: BESS_OZE (resetuj)" : "Koszyk BESS_OZE"}
        </a>
        <a href={mapaHref(bucket === "HV_GRID" ? "" : "HV_GRID")}>
          {bucket === "HV_GRID" ? "Koszyk: HV_GRID (resetuj)" : "Koszyk HV_GRID"}
        </a>
      </div>
      {failed && <p>Nie udało się wczytać historii ogłoszeń.</p>}
      <PlMap points={points} />
      {noPlace.length > 0 && (
        <p style={{ marginTop: 8, opacity: 0.8 }}>
          Poza mapą (brak ustalonej lokalizacji): {noPlace.length}
        </p>
      )}
    </main>
  );
}