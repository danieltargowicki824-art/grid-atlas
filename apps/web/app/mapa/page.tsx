import { loadHistory } from "../../lib/db";
import { coordsFor } from "../../lib/coords";
import { guessLocation } from "../../lib/location";
import { matchesRegion } from "../../lib/search";
import { latestVersions } from "../../lib/versions";
import { deadlineLabel, isActive } from "../../lib/deadline";
import { shortTitle } from "../../lib/classify";
import PlMap, { type MapPoint } from "./map";

export const dynamic = "force-dynamic";

type Params = {
  woj?: string | string[];
  gmina?: string | string[];
};

const first = (value?: string | string[]) => (Array.isArray(value) ? value[0] : value) ?? "";

export default async function Mapa({ searchParams }: { searchParams: Promise<Params> }) {
  const params = await searchParams;
  const woj = first(params.woj).trim();
  const gmina = first(params.gmina).trim();
  const today = new Date().toLocaleDateString("sv-SE", { timeZone: "Europe/Warsaw" });
  let failed = false;
  let open: ReturnType<typeof latestVersions> = [];
  try {
    open = latestVersions(loadHistory())
      .filter((n) => isActive(n, today))
      .filter((n) => matchesRegion(guessLocation(n.title, n.buyer), { voivodeship: woj, municipality: gmina }));
  } catch {
    failed = true;
  }
  const byCity = new Map<string, MapPoint>();
  const noPlace: typeof open = [];
  for (const n of open) {
    const city = guessLocation(n.title, n.buyer).municipality;
    const xy = coordsFor(city);
    if (!xy) {
      noPlace.push(n);
      continue;
    }
    const point = byCity.get(city) ?? { name: city, lat: xy[0], lon: xy[1], items: [] };
    point.items.push({ title: shortTitle(n.title), url: n.url, deadline: deadlineLabel(n.deadlines, today, n.kind ?? "", n.deadlineType ?? "") });
    byCity.set(city, point);
  }
  const points = [...byCity.values()];
  return (
    <main>
      <div style={{ display: "flex", gap: 12, alignItems: "center", flexWrap: "wrap", marginBottom: 8 }}>
        <a href="/projekty">← Wróć do projektów (/projekty)</a>
        {(woj || gmina) && (
          <span style={{ fontSize: 13, color: "#0f766e", fontWeight: 600 }}>
            Aktywny filtr: {gmina || "wszystkie gminy"} ({woj || "wszystkie województwa"})
          </span>
        )}
      </div>      <p><a href="/">← Powrót do listy przetargów</a></p>
      <h1>Mapa otwartych przetargów</h1>
      <p className="meta">
        Wersja robocza. Punkt oznacza <strong>środek miasta</strong>, a nie miejsce inwestycji. Na mapie są tylko miasta, które program rozpoznaje na pewno;
        lokalizacja jest szacowana z tytułu lub zamawiającego i wymaga weryfikacji. Podkład mapy: OpenStreetMap.
      </p>
      <form action="/mapa">
        <input type="search" name="woj" defaultValue={woj} key={`woj-${woj}`} placeholder="Województwo (np. zachodniopomorskie)" aria-label="Województwo" />
        <input type="search" name="gmina" defaultValue={gmina} key={`gmina-${gmina}`} placeholder="Gmina (np. Sławno)" aria-label="Gmina" />
        <button>Filtruj</button>
        {(woj || gmina) && <a href="/mapa">Wyczyść filtr regionu</a>}
      </form>
      {failed && <p className="status">Baza jest jeszcze pusta. Otwórz najpierw stronę główną.</p>}
      <p className="meta">Otwarte przetargi: {open.length}. Na mapie: {open.length - noPlace.length}. Bez rozpoznanego miasta: {noPlace.length}.</p>
      <PlMap points={points} />
      {noPlace.length > 0 && (
        <details>
          <summary>Bez rozpoznanego miasta ({noPlace.length})</summary>
          <ol>
            {noPlace.map((n) => (
              <li key={n.id}>
                <a href={n.url} target="_blank" rel="noreferrer">{shortTitle(n.title)}</a>
                <span>{n.buyer}</span>
                <span>{deadlineLabel(n.deadlines, today, n.kind ?? "", n.deadlineType ?? "")}</span>
              </li>
            ))}
          </ol>
        </details>
      )}
    </main>
  );
}