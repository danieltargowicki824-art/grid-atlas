import { lastDays, loadRows, summarize, syncDays } from "../../lib/pse";
import { buildGridPredictSignal } from "../../lib/grid-predict";
import Chart, { type Point, type Tick } from "./chart";

export const dynamic = "force-dynamic";

const pl = (n: number) => Math.round(n).toLocaleString("pl-PL");

export default async function Pse() {
  const today = new Date().toLocaleDateString("sv-SE", { timeZone: "Europe/Warsaw" });
  const days = lastDays(today, 7);
  let errors = 0;
  let failed = false;
  let summary: ReturnType<typeof summarize> = [];
  let points: Point[] = [];
  const ticks: Tick[] = [];
  try {
    errors = await syncDays(days, new Date().toISOString());
    const rows = loadRows(days);
    summary = summarize(rows);
    let lastDay = "";
    points = rows.map((r, i) => {
      if (r.day !== lastDay) {
        lastDay = r.day;
        ticks.push({ i, label: `${r.day.slice(8, 10)}.${r.day.slice(5, 7)}` });
      }
      return { label: `${r.day} ${r.period}`, demand: r.demand, wind: r.wind, pv: r.pv };
    });
  } catch (error) {
    console.error(error);
    failed = true;
  }

  const predict = buildGridPredictSignal(summary);

  return (
    <main>
      <p><a href="/">← Wróć do przetargów</a></p>
      <h1>KSE: zapotrzebowanie na moc</h1>
      <p className="status">Wersja testowa, tylko do użytku lokalnego. Warunki wykorzystania danych z raporty.pse.pl i API nie są jeszcze potwierdzone przez PSE, więc nie publikuj tych danych.</p>
      <p className="meta">Źródło: PSE S.A. (raporty.pse.pl), raport dobowy z funkcjonowania KSE, dane co 15 minut. Dane za dany dzień pojawiają się następnej nocy. Pobrano: {new Date().toLocaleString("pl-PL", { timeZone: "Europe/Warsaw" })}. Wartości w MW (założenie: PSE podaje moc w megawatach).</p>
      {summary.length > 0 && (
        <section className="status" aria-label="GRID PREDICT">
          <strong>GRID PREDICT:</strong> {predict.label} — {predict.rationale}
          {(predict.focus === "BESS_OZE" || predict.focus === "HV_GRID") && (
            <>{" "}· <a href={`/mapa?bucket=${predict.focus}`}>Otwórz mapę dla koszyka {predict.focus}</a></>
          )}
        </section>
      )}
      {failed && <p className="status">Nie udało się zapisać lub odczytać danych.</p>}
      {errors > 0 && <p className="status">Nie udało się pobrać {errors} z {days.length} dni z PSE. Pokazuję to, co już jest w bazie.</p>}
      {!failed && summary.length === 0 && <p>Brak danych.</p>}
      {points.length > 1 && <Chart points={points} ticks={ticks} />}
      {summary.length > 0 && (
        <div className="scroll">
        <table>
          <thead>
            <tr><th>Dzień</th><th>Średnie</th><th>Szczyt (okres)</th><th>Minimum</th><th>Maks. wiatr</th><th>Maks. PV</th><th>Pomiarów</th></tr>
          </thead>
          <tbody>
            {summary.map((d) => (
              <tr key={d.day}>
                <td>{d.day}</td><td>{pl(d.avg)}</td><td>{pl(d.peak)} ({d.peakPeriod})</td><td>{pl(d.min)}</td>
                <td>{pl(d.maxWind)}</td><td>{pl(d.maxPv)}</td><td>{d.count}</td>
              </tr>
            ))}
          </tbody>
        </table>
        </div>
      )}
    </main>
  );
}