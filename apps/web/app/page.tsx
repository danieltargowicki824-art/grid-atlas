import { isEnergy, shortTitle, types } from "../lib/classify";
import { CPV, getNotices, type Notice } from "../lib/ted";

const modules = [
  ["Signal", "Wykrywanie i monitorowanie inwestycji"],
  ["Predict", "Prognozy zapotrzebowania na energię"],
  ["Timeline", "Etapy życia inwestycji"],
  ["Map", "Analiza na mapie"],
  ["Finder", "Wyszukiwanie lokalizacji"],
  ["Score", "Ocena lokalizacji"],
  ["Opportunity", "Szanse biznesowe"],
  ["AI", "Wsparcie analityczne"],
  ["Report", "Raporty"],
  ["Guardian", "Monitoring i alerty"],
];

export const dynamic = "force-dynamic";

function NoticeList({ items }: { items: Notice[] }) {
  return (
    <ol>
      {items.map((n) => (
        <li key={n.id}>
          {types(n.codes).map((type) => (
            <em key={type}>{type}</em>
          ))}
          <a href={n.url} target="_blank" rel="noreferrer">{shortTitle(n.title)}</a>
          <span>{n.buyer}</span>
          <span>Opublikowano: {n.date} · nr {n.id}</span>
        </li>
      ))}
    </ol>
  );
}

export default async function Home() {
  let notices: Notice[] = [];
  let failed = false;
  try {
    notices = await getNotices();
  } catch (error) {
    console.error(error);
    failed = true;
  }
  const fetchedAt = new Date().toLocaleString("pl-PL", { timeZone: "Europe/Warsaw" });

  const energy = notices.filter((n) => isEnergy(n.title));
  const other = notices.filter((n) => !isEnergy(n.title));

  return (
    <main>
      <h1>GRID ATLAS</h1>
      <p>Analiza energetyki, infrastruktury i inwestycji. Pierwszy rynek: Polska.</p>
      <p className="status">Wersja robocza. Działa tylko pierwsza lista przetargów, pozostałe moduły są planowane.</p>

      <h2>Najnowsze przetargi z TED</h2>
      <p className="meta">Źródło: TED (Tenders Electronic Daily). Pobrano: {fetchedAt}. Kody CPV: {CPV.join(", ")}.</p>
      {failed && <p className="status">Nie udało się pobrać danych z TED. Odśwież stronę za chwilę.</p>}
      {!failed && <p className="meta">Dopasowanie do energetyki jest automatyczne i może się mylić.</p>}
      {!failed && energy.length === 0 && <p>Brak dopasowanych ogłoszeń.</p>}
      <NoticeList items={energy} />
      {other.length > 0 && (
        <details>
          <summary>Do sprawdzenia ({other.length}): pasuje kod CPV, ale tytuł nie wskazuje na energetykę</summary>
          <NoticeList items={other} />
        </details>
      )}

      <h2>Moduły</h2>
      <ul>
        {modules.map(([name, text]) => (
          <li key={name}>
            <strong>GRID {name.toUpperCase()}</strong>
            <span>{text}</span>
          </li>
        ))}
      </ul>
    </main>
  );
}