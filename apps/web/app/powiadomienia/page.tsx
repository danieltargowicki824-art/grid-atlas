import { classifyInvestment } from "../../lib/classify";
import { loadHistory, unreadIds, saveHistory } from "../../lib/db";
import { buildDigest } from "../../lib/digest";
import { guessLocation } from "../../lib/location";
import { matchesRegion } from "../../lib/search";
import { getNotices } from "../../lib/ted";
import { latestVersions } from "../../lib/versions";
import { deadlineLabel, isActive } from "../../lib/deadline";

export const dynamic = "force-dynamic";

type Params = {
  woj?: string | string[];
  gmina?: string | string[];
};

const first = (value?: string | string[]) => (Array.isArray(value) ? value[0] : value) ?? "";

export default async function Powiadomienia({ searchParams }: { searchParams: Promise<Params> }) {
  const params = await searchParams;
  const woj = first(params.woj).trim();
  const gmina = first(params.gmina).trim();
  const today = new Date().toLocaleDateString("sv-SE", { timeZone: "Europe/Warsaw" });
  let error = "";
  try {
    const notices = await getNotices();
    saveHistory(notices, new Date().toISOString());
  } catch {
    error = "Nie udało się pobrać nowych danych z TED, pokazuję to, co jest w bazie.";
  }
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
      { voivodeship: woj, municipality: gmina }
    );
  } catch {
    error = error || "Baza jest jeszcze pusta. Otwórz najpierw stronę główną.";
  }
  return (
    <main>
      <p><a href="/">← Powrót do listy przetargów</a></p>
      <h1>Podgląd powiadomień</h1>
      <p className="meta">Wersja robocza. Wiadomości są tylko do podglądu — nic nie jest wysyłane. Tropy lokalizacji są szacunkowe i wymagają weryfikacji.</p>
      <form action="/powiadomienia">
        <input type="search" name="woj" defaultValue={woj} key={`woj-${woj}`} placeholder="Województwo (np. zachodniopomorskie)" aria-label="Województwo" />
        <input type="search" name="gmina" defaultValue={gmina} key={`gmina-${gmina}`} placeholder="Gmina (np. Sławno)" aria-label="Gmina" />
        <button>Filtruj</button>        {(woj || gmina) && (
          <>
            {" "}·{" "}
            <a href={`/mapa?${new URLSearchParams({ ...(woj ? { woj } : {}), ...(gmina ? { gmina } : {}) }).toString()}`}>
              Otwórz region na mapie
            </a>
            {" "}· <a href="/powiadomienia">Wyczyść filtr regionu</a>
          </>
        )}      </form>
      {error && <p className="status">{error}</p>}
      <h2>Temat wiadomości</h2>
      <p>{digest.subject || "Brak podglądu"}</p>
      <h2>Treść wiadomości ({digest.count})</h2>
      <pre>{digest.body}</pre>
    </main>
  );
}