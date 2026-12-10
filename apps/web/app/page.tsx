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

  return (
    <main>
      <h1>GRID ATLAS</h1>
      <p>Analiza energetyki, infrastruktury i inwestycji. Pierwszy rynek: Polska.</p>
      <p className="status">Wersja robocza. Działa tylko pierwsza lista przetargów, pozostałe moduły są planowane.</p>

      <h2>Najnowsze przetargi z TED</h2>
      <p className="meta">Źródło: TED (Tenders Electronic Daily). Pobrano: {fetchedAt}. Kody CPV: {CPV.join(", ")}.</p>
      {failed && <p className="status">Nie udało się pobrać danych z TED. Odśwież stronę za chwilę.</p>}
      {!failed && notices.length === 0 && <p>Brak ogłoszeń dla tych kodów.</p>}
      <ol>
        {notices.map((n) => (
          <li key={n.id}>
            <a href={n.url} target="_blank" rel="noreferrer">{n.title}</a>
            <span>{n.buyer}</span>
            <span>Opublikowano: {n.date} · nr {n.id}</span>
          </li>
        ))}
      </ol>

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