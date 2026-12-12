import { loadHistory } from "../../lib/db";
import { coordsFor } from "../../lib/coords";
import { guessLocation } from "../../lib/location";
import { latestVersions } from "../../lib/versions";
import { deadlineLabel, isActive } from "../../lib/deadline";
import { shortTitle } from "../../lib/classify";
import PlMap, { type MapPoint } from "./map";

export const dynamic = "force-dynamic";

export default function Mapa() {
  const today = new Date().toLocaleDateString("sv-SE", { timeZone: "Europe/Warsaw" });
  let failed = false;
  let open: ReturnType<typeof latestVersions> = [];
  try {
    open = latestVersions(loadHistory()).filter((n) => isActive(n, today));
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
      <p><a href="/">← Powrót do listy przetargów</a></p>
      <h1>Mapa otwartych przetargów</h1>
      <p className="meta">
        Wersja robocza. Punkt oznacza <strong>środek miasta</strong>, a nie miejsce inwestycji. Na mapie są tylko miasta, które program rozpoznaje na pewno;
        lokalizacja jest szacowana z tytułu lub zamawiającego i wymaga weryfikacji. Podkład mapy: OpenStreetMap.
      </p>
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