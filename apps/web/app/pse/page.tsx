import { lastDays, loadRows, summarize, syncDays } from "../../lib/pse";

export const dynamic = "force-dynamic";

const pl = (n: number) => Math.round(n).toLocaleString("pl-PL");

export default async function Pse() {
  const today = new Date().toLocaleDateString("sv-SE", { timeZone: "Europe/Warsaw" });
  const days = lastDays(today, 7);
  let errors = 0;
  let failed = false;
  let summary: ReturnType<typeof summarize> = [];
  try {
    errors = await syncDays(days, new Date().toISOString());
    summary = summarize(loadRows(days));
  } catch (error) {
    console.error(error);
    failed = true;
  }

  return (
    <main>
      <p><a href="/">← Wróć do przetargów</a></p>
      <h1>KSE: zapotrzebowanie na moc</h1>
      <p className="status">Wersja testowa, tylko do użytku lokalnego. Warunki wykorzystania danych z raporty.pse.pl i API nie są jeszcze potwierdzone przez PSE, więc nie publikuj tych danych.</p>
      <p className="meta">Źródło: PSE S.A. (raporty.pse.pl), raport dobowy z funkcjonowania KSE, dane co 15 minut. Dane za dany dzień pojawiają się następnej nocy. Pobrano: {new Date().toLocaleString("pl-PL", { timeZone: "Europe/Warsaw" })}. Wartości w MW (założenie: PSE podaje moc w megawatach).</p>
      {failed && <p className="status">Nie udało się zapisać lub odczytać danych.</p>}
      {errors > 0 && <p className="status">Nie udało się pobrać {errors} z {days.length} dni z PSE. Pokazuję to, co już jest w bazie.</p>}
      {!failed && summary.length === 0 && <p>Brak danych.</p>}
      {summary.length > 0 && (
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
      )}
    </main>
  );
}