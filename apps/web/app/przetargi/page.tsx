import { classifyInvestment, isEnergy, shortTitle, types } from "../../lib/classify";
import { guessLocation } from "../../lib/location";
import { matches, matchesRegion } from "../../lib/search";
import { newestDate } from "../../lib/fresh";
import { loadHistory, saveHistory, unreadIds } from "../../lib/db";
import { latestVersions } from "../../lib/versions";
import { deadlineLabel, isActive, onlyOpen } from "../../lib/deadline";
import { CPV, getNotices, type Notice } from "../../lib/ted";
import { SendToProjektyButton } from "../send-to-projekty";
import { lastDays, loadRows, summarize } from "../../lib/pse";
import { buildGridPredictSignal, scoreTenderForGridPredict, type GridPredictSignal } from "../../lib/grid-predict";
import { VOIVODESHIPS_PL } from "../../lib/voivodeships";



export const dynamic = "force-dynamic";
const DEMO = process.env.DEMO_MODE === "1";

const FILTERS = ["Linie energetyczne", "Stacje elektroenergetyczne", "Fotowoltaika", "Elektrownie i ciepłownie"];

type Params = {
  q?: string | string[];
  type?: string | string[];
  open?: string | string[];
  woj?: string | string[];
  gmina?: string | string[];
  sort?: string | string[];
  bucket?: string | string[];
};

const first = (value?: string | string[]) => (Array.isArray(value) ? value[0] : value) ?? "";

// Wartosc zamowienia z TED: pokazujemy tylko to, co podal zamawiajacy; brak = "nieznana".
// Do sortowania liczymy tylko kwoty w PLN (nie przeliczamy walut); reszta laduje na koncu.
const valueForSort = (n: Notice) => (n.value && n.value.currency === "PLN" ? n.value.amount : -1);
const valueLabel = (n: Notice) => {
  if (!n.value) return "nieznana";
  const kind = n.value.basis === "total" ? "wartość łączna" : n.value.basis === "lot" ? "suma podanych części" : "szacowana";
  return `${n.value.amount.toLocaleString("pl-PL", { maximumFractionDigits: 0 })} ${n.value.currency} (${kind}, dane TED)`;
};
const link = (q: string, type: string, open: string, woj = "", gmina = "", sort = "", bucket = "") =>
  `/przetargi?${new URLSearchParams({ q, type, open, woj, gmina, sort, bucket })}`;

function NoticeList({ items, newest, today, predictSignal, showClassification = false }: { items: Notice[]; newest: string; today: string; predictSignal: GridPredictSignal; showClassification?: boolean }) {
  return (
    <ol>
      {items.map((n) => {
        const cls = classifyInvestment(n.title, n.codes);
        const loc = guessLocation(n.title, n.buyer);
        const predict = scoreTenderForGridPredict(n.title, n.buyer, predictSignal);
        return (
          <li key={n.id}>
            {n.date === newest && <em className="new">NOWE</em>}
            {types(n.codes).map((type) => (
              <em key={type}>{type}</em>
            ))}
            <em>GRID PREDICT: {predict.score} pkt ({predict.matchedBucket})</em>
            {showClassification && <em>Sektor: {cls.sector} · pewność: {cls.confidence}</em>}
            {showClassification && cls.needsReview && <em className="new">DO SPRAWDZENIA</em>}
            <a href={n.url} target="_blank" rel="noreferrer">{shortTitle(n.title)}</a>
            <span>{n.buyer}</span>
            <span>{"Wartość zamówienia: "}{valueLabel(n)}</span>
            {loc.source !== "brak" && (
              <span>
                Trop lokalizacji (szacowany, do weryfikacji): {loc.label} [źródło: {loc.source}]
                {loc.voivodeship !== "nieokreślone" ? ` · woj. ${loc.voivodeship}` : ""}
                {loc.municipality !== "nieokreślona" ? ` · gmina ${loc.municipality}` : ""}
              </span>
            )}
            <span>{deadlineLabel(n.deadlines, today, n.kind, n.deadlineType)}</span>
            <span>Opublikowano: {n.date} · nr {n.id}</span>
            {!DEMO && (<SendToProjektyButton
              noticeId={n.id}
              title={shortTitle(n.title)}
              buyer={n.buyer}
              url={n.url}
              date={n.date}
              voivodeship={loc.voivodeship}
              municipality={loc.municipality}
              cpvTypes={types(n.codes)}
            />)}
            {n.earlier?.length > 0 && (
              <span>
                Wcześniejsze wpisy: {n.earlier.map((e) => <a key={e.id} href={e.url} target="_blank" rel="noreferrer">{e.id} </a>)}
              </span>
            )}
          </li>
        );
      })}
    </ol>
  );
}

export default async function Home({ searchParams }: { searchParams: Promise<Params> }) {
  const params = await searchParams;
  const q = first(params.q).trim();
  const type = first(params.type);
  const open = ["1", "2", "3", "4", "5"].includes(first(params.open)) ? first(params.open) : "";
  const woj = first(params.woj).trim();
  const gmina = first(params.gmina).trim();
  const sort = first(params.sort) === "predict" ? "predict" : first(params.sort) === "value" ? "value" : "";
  const bucket = ["BESS_OZE", "HV_GRID"].includes(first(params.bucket)) ? first(params.bucket) : "";

  let notices: Notice[] = [];
  let failed = false;
  try {
    notices = await getNotices();
  } catch (error) {
    console.error(error);
    failed = true;
  }
  let history: { total: number; since: string } | null = null;
  if (!failed) {
    try {
      history = saveHistory(notices, new Date().toISOString());
    } catch (error) {
      console.error(error);
    }
  }
  const unread = history ? unreadIds() : new Set<string>();
  const fetchedAt = new Date().toLocaleString("pl-PL", { timeZone: "Europe/Warsaw" });
  const today = new Date().toLocaleDateString("sv-SE", { timeZone: "Europe/Warsaw" });

  const pool = latestVersions((open === "3" || open === "4") && history ? loadHistory() : notices);
  const enriched = pool.map((n) => ({
    notice: n,
    loc: guessLocation(n.title, n.buyer),
    cls: classifyInvestment(n.title, n.codes),
    cpvTypes: types(n.codes),
  }));

  const availableVoivodeships = Array.from(
    new Set(
      enriched
        .map((item) => item.loc.voivodeship)
        .filter((v) => v && v !== "nieokreślone")
    )
  ).sort((a, b) => a.localeCompare(b, "pl"));

  const matched = enriched
    .filter(
      (item) =>
        matches(`${item.notice.title} ${item.notice.buyer} ${item.notice.id}`, item.cpvTypes, q, type) &&
        matchesRegion(item.loc, { voivodeship: woj, municipality: gmina })
    )
    .map((item) => item.notice);

  let predictSignal: GridPredictSignal = buildGridPredictSignal([]);
  try { predictSignal = buildGridPredictSignal(summarize(loadRows(lastDays(today, 7)))); } catch (error) { console.error(error); }
  const newest = newestDate(notices);
  const effectiveOpen = open || "1";
  const sortByPredict = sort === "predict";
  const found = effectiveOpen === "1" ? onlyOpen(matched, today) : effectiveOpen === "2" ? matched.filter((n) => n.date === newest) : effectiveOpen === "4" ? matched.filter((n) => unread.has(n.id)) : effectiveOpen === "5" ? matched.filter((n) => isActive(n, today)) : matched;
  const energy: Notice[] = [];
  const other: Notice[] = [];
  const scoreNotice = (n: Notice) => scoreTenderForGridPredict(n.title, n.buyer, predictSignal);
  const filteredFound = bucket ? found.filter((n) => scoreNotice(n).matchedBucket === bucket) : found;
  const sortedFound = sortByPredict ? [...filteredFound].sort((a, b) => scoreNotice(b).score - scoreNotice(a).score) : sort === "value" ? [...filteredFound].sort((a, b) => valueForSort(b) - valueForSort(a)) : filteredFound;
  for (const n of sortedFound) {
    if (isEnergy(n.title) && classifyInvestment(n.title, n.codes).sector === "Energetyka") {
      energy.push(n);
    } else {
      other.push(n);
    }
  }

  return (
    <main className="home-dark-shell">
      <style>{`
    .home-dark-shell {
      background: #070d16 !important;
      color: #f1f5f9 !important;
      min-height: 100vh;
    }
    .home-dark-shell div,
    .home-dark-shell section,
    .home-dark-shell article,
    .home-dark-shell header,
    .home-dark-shell aside,
    .home-dark-shell label,
    .home-dark-shell span,
    .home-dark-shell p,
    .home-dark-shell strong {
      color: inherit;
    }
    .home-dark-shell input,
    .home-dark-shell select,
    .home-dark-shell textarea {
      background: #0f1c2e !important;
      color: #f8fafc !important;
      border: 1px solid #334866 !important;
      border-radius: 8px;
      padding: 7px 10px;
    }
    .home-dark-shell input::placeholder {
      color: #94a3b8 !important;
    }
    .home-dark-shell a {
      color: #7dd3fc;
    }
  `}</style>
      
      
      <h1>GRID ATLAS</h1>
      <p>Analiza energetyki, infrastruktury i inwestycji. Pierwszy rynek: Polska.</p>
      <p className="status">Wersja robocza. Działa tylko pierwsza lista przetargów, pozostałe moduły są planowane.</p>

      <h2>Najnowsze przetargi z TED</h2>
      <p className="meta">
  {"Sortowanie według wartości zamówienia: "}
  <a href={link(q, type, open, woj, gmina, sort === "value" ? "" : "value", bucket)}>{sort === "value" ? "największe (resetuj)" : "największe najpierw"}</a>
  {" · brak wartości w ogłoszeniu = nieznana"}
</p>
      <p className="meta"><strong>GRID PREDICT:</strong> {predictSignal.label} — {predictSignal.rationale} · <a href={link(q, type, open, woj, gmina, sortByPredict ? "" : "predict", bucket)}>{sortByPredict ? "Sortowanie: GRID PREDICT (resetuj)" : "Sortuj po GRID PREDICT"}</a> · <a href={link(q, type, open, woj, gmina, sort, bucket === "BESS_OZE" ? "" : "BESS_OZE")}>Koszyk BESS_OZE</a> · <a href={link(q, type, open, woj, gmina, sort, bucket === "HV_GRID" ? "" : "HV_GRID")}>Koszyk HV_GRID</a></p>
      <p className="meta">Źródło: TED (Tenders Electronic Daily). Pobrano: {fetchedAt}. Kody CPV: {CPV.join(", ")}.</p>
      {history && <p className="meta">W Twojej bazie: {history.total} ogłoszeń (zapisywane od {history.since}).</p>}
      {!failed && !history && <p className="status">Nie udało się zapisać historii. Lista poniżej działa normalnie.</p>}
      {failed && <p className="status">Nie udało się pobrać danych z TED. Odśwież stronę za chwilę.</p>}
      {!failed && (
        <>
          <details open={Boolean(q || type || woj || gmina)}>
            <summary>Filtry, województwa i tryby</summary>
            <form action="/">
              <input type="search" name="q" defaultValue={q} key={q} placeholder="Szukaj: miasto, firma, słowo" aria-label="Szukaj" />
              <select name="woj" defaultValue={woj} key={`woj-${woj}`} aria-label="Województwo"><option value="">Wszystkie województwa</option>{VOIVODESHIPS_PL.map((v) => (<option key={v} value={v}>{v}</option>))}{woj && !VOIVODESHIPS_PL.includes(woj as (typeof VOIVODESHIPS_PL)[number]) && (<option value={woj}>{woj}</option>)}</select> <input type="search" name="gmina" defaultValue={gmina} key={`gmina-${gmina}`} placeholder="Gmina (np. Sławno)" aria-label="Gmina" />
              <input type="hidden" name="type" value={type} />
              <button>Szukaj</button>
            </form>
            {availableVoivodeships.length > 0 && (
              <nav aria-label="Województwa">
                <a href={link(q, type, open, "", gmina)} aria-current={woj === ""}>Wszystkie woj.</a>
                {availableVoivodeships.map((v) => (
                  <a key={v} href={link(q, type, open, woj === v ? "" : v, gmina)} aria-current={woj === v}>
                    {v}
                  </a>
                ))}
              </nav>
            )}
            <nav>
              <a href={link(q, "", open, woj, gmina)} aria-current={type === ""}>Wszystkie</a>
              {FILTERS.map((name) => (
                <a key={name} href={link(q, name, open, woj, gmina)} aria-current={type === name}>{name}</a>
              ))}
              <a href={link(q, type, open === "1" ? "" : "1", woj, gmina)} aria-current={open === "1"}>Tylko otwarte (od najpilniejszych)</a>
              <a href={link(q, type, open === "2" ? "" : "2", woj, gmina)} aria-current={open === "2"}>Tylko nowe ({newest})</a>
              <a href={link(q, type, open === "3" ? "" : "3", woj, gmina)} aria-current={open === "3"}>Archiwum (cała baza)</a>
              {!DEMO && <a href={link(q, type, open === "4" ? "" : "4", woj, gmina)} aria-current={open === "4"}>Nieprzeczytane ({unread.size})</a>}
              <a href={link(q, type, open === "5" ? "" : "5", woj, gmina)} aria-current={open === "5"}>Ukryj zakończone</a>
            </nav>
          </details>
          <p className="meta">
            Pasuje: {found.length} z {pool.length} {open === "3" || open === "4" ? "przetargów z Twojej bazy; starsze dane mogą być nieaktualne" : "przetargów z najnowszych ogłoszeń (powtórzenia połączone)"} (nie całe archiwum TED).
            Dopasowanie do energetyki jest automatyczne i może się mylić; tropy lokalizacji są wyłącznie szacunkowe i wymagają weryfikacji.
          </p>
          <p className="meta">
            {!DEMO && (<a href={`/export?${new URLSearchParams({ q, type, open, woj, gmina, bucket })}`}>Pobierz do Excela (CSV)</a>)} ·{" "}
            {!DEMO && <a href="/powiadomienia">Podgląd powiadomień</a>} · {(() => {
                  const mapParams = new URLSearchParams();
                  if (woj) mapParams.set("woj", woj);
                  if (gmina) mapParams.set("gmina", gmina);
                  if (bucket) mapParams.set("bucket", bucket);
                  const mapQuery = mapParams.toString();
                  return <a href={mapQuery ? `/mapa?${mapQuery}` : "/mapa"}>Mapa otwartych przetargów</a>;
                })()}
          </p>
          {!DEMO && unread.size > 0 && <form action="/read" method="post"><button>Oznacz wszystko jako przeczytane</button></form>}
          {(q || type || open || woj || gmina) && <p className="meta"><a href="/przetargi">Wyczyść filtry</a></p>}
        </>
      )}
      {!failed && found.length === 0 && <p>Brak pasujących ogłoszeń.</p>}
      <NoticeList items={energy} newest={newest} today={today} predictSignal={predictSignal} />
      {other.length > 0 && (
        <details open={energy.length === 0}>
          <summary>Do sprawdzenia ({other.length}): klasyfikacja automatyczna wskazuje na inny sektor lub wymaga weryfikacji</summary>
          <NoticeList items={other} newest={newest} today={today} predictSignal={predictSignal} showClassification />
        </details>
      )}

      <h2>Dane z sieci</h2>
      {!DEMO && (<p className="meta"><a href="/pse">KSE: zapotrzebowanie na moc (wersja testowa, PSE)</a></p>)}
    </main>
  );
}

