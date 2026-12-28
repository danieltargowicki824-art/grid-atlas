import { classifyInvestment } from "../../lib/classify";
import { loadHistory, unreadIds, saveHistory } from "../../lib/db";
import { buildDigest, type DigestBucket } from "../../lib/digest";
import { buildGridPredictSignal, scoreTenderForGridPredict } from "../../lib/grid-predict";
import { guessLocation } from "../../lib/location";
import { lastDays, loadRows, summarize } from "../../lib/pse";
import { matchesRegion } from "../../lib/search";
import { getNotices } from "../../lib/ted";
import { latestVersions } from "../../lib/versions";
import { deadlineLabel, isActive } from "../../lib/deadline";
import { VOIVODESHIPS_PL } from "../../lib/voivodeships";

export const dynamic = "force-dynamic";

type Params = {
  woj?: string | string[];
  gmina?: string | string[];
  bucket?: string | string[];
};

const first = (value?: string | string[]) => (Array.isArray(value) ? value[0] : value) ?? "";

const parseBucket = (value: string): DigestBucket | undefined =>
  value === "BESS_OZE" || value === "HV_GRID" ? value : undefined;

export default async function Powiadomienia({ searchParams }: { searchParams: Promise<Params> }) {
  const params = await searchParams;
  const woj = first(params.woj).trim();
  const gmina = first(params.gmina).trim();
  const bucket = parseBucket(first(params.bucket).trim());
  const today = new Date().toLocaleDateString("sv-SE", { timeZone: "Europe/Warsaw" });
  let error = "";
  try {
    const notices = await getNotices();
    saveHistory(notices, new Date().toISOString());
  } catch {
    error = "Nie udało się pobrać nowych danych z TED, pokazuję to, co jest w bazie.";
  }
  const pseRows = loadRows(lastDays(today, 7));
  const predictSignal = buildGridPredictSignal(summarize(pseRows));
  let digest = { subject: "", body: "", count: 0 };
  try {
    digest = buildDigest(
      loadHistory(),
      unreadIds(),
      today,
      {
        latestVersions,
        deadlineLabel,
        isActive,
        classifyInvestment,
        guessLocation,
        matchesRegion,
      },
      {
        voivodeship: woj,
        municipality: gmina,
        bucket,
        predictSignal,
        scoreTender: scoreTenderForGridPredict,
      }
    );
  } catch {
    error = error || "Baza jest jeszcze pusta. Otwórz najpierw stronę główną.";
  }
  const mapQuery = new URLSearchParams({
    ...(woj ? { woj } : {}),
    ...(gmina ? { gmina } : {}),
    ...(bucket ? { bucket } : {}),
  }).toString();

  return (
    <main>
      <p><a href="/">← Powrót do listy przetargów</a></p>
      <h1>Podgląd powiadomień</h1>
      <p className="meta">Wersja robocza. Wiadomości są tylko do podglądu — nic nie jest wysyłane. Tropy lokalizacji są szacunkowe i wymagają weryfikacji.</p>
      <form action="/powiadomienia">
        <select name="woj" defaultValue={woj} key={`woj-${woj}`} aria-label="Województwo"><option value="">Wszystkie województwa</option>{VOIVODESHIPS_PL.map((v) => (<option key={v} value={v}>{v}</option>))}{woj && !VOIVODESHIPS_PL.includes(woj as (typeof VOIVODESHIPS_PL)[number]) && (<option value={woj}>{woj}</option>)}</select>
        <input type="search" name="gmina" defaultValue={gmina} key={`gmina-${gmina}`} placeholder="Gmina (np. Sławno)" aria-label="Gmina" />
        <select name="bucket" defaultValue={bucket ?? ""} key={`bucket-${bucket ?? ""}`} aria-label="Koszyk GRID PREDICT">
          <option value="">Wszystkie koszyki</option>
          <option value="BESS_OZE">BESS_OZE</option>
          <option value="HV_GRID">HV_GRID</option>
        </select>
        <button>Filtruj</button>
        {(woj || gmina || bucket) && (
          <>
            {" "}·{" "}
            <a href={mapQuery ? `/mapa?${mapQuery}` : "/mapa"}>
              Otwórz na mapie
            </a>
            {" "}· <a href="/powiadomienia">Wyczyść filtry</a>
          </>
        )}
      </form>
      {error && <p className="status">{error}</p>}
      <h2>Temat wiadomości</h2>
      <p>{digest.subject || "Brak podglądu"}</p>
      <h2>Treść wiadomości ({digest.count})</h2>
      <pre>{digest.body}</pre>
    </main>
  );
}