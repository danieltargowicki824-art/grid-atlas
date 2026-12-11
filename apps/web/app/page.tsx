import { isEnergy, shortTitle, types } from "../lib/classify";
import { matches } from "../lib/search";
import { deadlineLabel } from "../lib/deadline";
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

const FILTERS = ["Linie energetyczne", "Stacje elektroenergetyczne", "Fotowoltaika", "Elektrownie i ciepłownie"];

type Params = { q?: string | string[]; type?: string | string[] };

const first = (value?: string | string[]) => (Array.isArray(value) ? value[0] : value) ?? "";

const link = (q: string, type: string) => `/?${new URLSearchParams({ q, type })}`;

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
          <span>{deadlineLabel(n.deadlines, new Date().toLocaleDateString("sv-SE", { timeZone: "Europe/Warsaw" }))}</span>
          <span>Opublikowano: {n.date} · nr {n.id}</span>
        </li>
      ))}
    </ol>
  );
}

export default async function Home({ searchParams }: { searchParams: Promise<Params> }) {
  const params = await searchParams;
  const q = first(params.q).trim();
  const type = first(params.type);

  let notices: Notice[] = [];
  let failed = false;
  try {
    notices = await getNotices();
  } catch (error) {
    console.error(error);
    failed = true;
  }
  const fetchedAt = new Date().toLocaleString("pl-PL", { timeZone: "Europe/Warsaw" });

  const found = notices.filter((n) => matches(`${n.title} ${n.buyer} ${n.id}`, types(n.codes), q, type));
  const energy = found.filter((n) => isEnergy(n.title));
  const other = found.filter((n) => !isEnergy(n.title));

  return (
    <main>
      <h1>GRID ATLAS</h1>
      <p>Analiza energetyki, infrastruktury i inwestycji. Pierwszy rynek: Polska.</p>
      <p className="status">Wersja robocza. Działa tylko pierwsza lista przetargów, pozostałe moduły są planowane.</p>

      <h2>Najnowsze przetargi z TED</h2>
      <p className="meta">Źródło: TED (Tenders Electronic Daily). Pobrano: {fetchedAt}. Kody CPV: {CPV.join(", ")}.</p>
      {failed && <p className="status">Nie udało się pobrać danych z TED. Odśwież stronę za chwilę.</p>}
      {!failed && (
        <>
          <form action="/">
            <input type="search" name="q" defaultValue={q} key={q} placeholder="Szukaj: miasto, firma, słowo" aria-label="Szukaj" />
            <input type="hidden" name="type" value={type} />
            <button>Szukaj</button>
          </form>
          <nav>
            <a href={link(q, "")} aria-current={type === ""}>Wszystkie</a>
            {FILTERS.map((name) => (
              <a key={name} href={link(q, name)} aria-current={type === name}>{name}</a>
            ))}
          </nav>
          <p className="meta">
            Pasuje: {found.length} z {notices.length} najnowszych ogłoszeń (nie całe archiwum TED).
            Dopasowanie do energetyki jest automatyczne i może się mylić.
          </p>
          {(q || type) && <p className="meta"><a href="/">Wyczyść filtry</a></p>}
        </>
      )}
      {!failed && found.length === 0 && <p>Brak pasujących ogłoszeń.</p>}
      <NoticeList items={energy} />
      {other.length > 0 && (
        <details open={energy.length === 0}>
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