// PSE: dane 15-minutowe z raportu dobowego KSE (his-wlk-cal). WERSJA TESTOWA: warunki wykorzystania
// danych z raporty.pse.pl / API czekają na potwierdzenie PSE (zob. docs/data-sources/pse.md).
import { DatabaseSync } from "node:sqlite";
import { mkdirSync } from "node:fs";
import { dirname, join } from "node:path";

const API = process.env.PSE_API_URL ?? "https://api.raporty.pse.pl/api/his-wlk-cal";
const FILE = join(process.cwd(), "..", "..", "data", "grid-atlas.db");

export type PseRow = { time: string; day: string; period: string; demand: number | null; wind: number | null; pv: number | null; published: string };

const num = (v: unknown): number | null => (typeof v === "number" && Number.isFinite(v) ? v : null);

// Odpowiedź API to {"value": [...]}; pola: demand, wi (wiatr), pv, dtime_utc, business_date, period
export function parseRows(data: any): PseRow[] {
  return (data?.value ?? [])
    .filter((r: any) => r?.dtime_utc && r?.business_date)
    .map((r: any) => ({
      time: String(r.dtime_utc), day: String(r.business_date), period: String(r.period ?? ""),
      demand: num(r.demand), wind: num(r.wi), pv: num(r.pv), published: String(r.publication_ts_utc ?? ""),
    }));
}

export async function fetchDay(day: string): Promise<PseRow[]> {
  const filter = encodeURIComponent(`business_date eq '${day}'`);
  const response = await fetch(`${API}?$first=200&$filter=${filter}`, { cache: "no-store", signal: AbortSignal.timeout(20000) });
  if (!response.ok) throw new Error(`PSE: HTTP ${response.status}`);
  return parseRows(await response.json());
}

function open(file: string) {
  if (file !== ":memory:") mkdirSync(dirname(file), { recursive: true });
  const db = new DatabaseSync(file);
  db.exec(`CREATE TABLE IF NOT EXISTS pse_load (time TEXT PRIMARY KEY, day TEXT, period TEXT,
    demand REAL, wind REAL, pv REAL, published TEXT, fetched_at TEXT)`);
  return db;
}

export function saveRows(rows: PseRow[], now: string, file = FILE): void {
  const db = open(file);
  try {
    const save = db.prepare(`INSERT INTO pse_load VALUES (?, ?, ?, ?, ?, ?, ?, ?)
      ON CONFLICT(time) DO UPDATE SET day = excluded.day, period = excluded.period, demand = excluded.demand,
        wind = excluded.wind, pv = excluded.pv, published = excluded.published, fetched_at = excluded.fetched_at`);
    for (const r of rows) save.run(r.time, r.day, r.period, r.demand, r.wind, r.pv, r.published, now);
  } finally {
    db.close();
  }
}

export function loadRows(days: string[], file = FILE): PseRow[] {
  const db = open(file);
  try {
    const marks = days.map(() => "?").join(",");
    return db.prepare(`SELECT * FROM pse_load WHERE day IN (${marks}) ORDER BY time`).all(...days).map((r: any) => ({
      time: r.time, day: r.day, period: r.period, demand: r.demand, wind: r.wind, pv: r.pv, published: r.published,
    }));
  } finally {
    db.close();
  }
}

// Ostatnie `count` dni przed dzisiaj (dane za dzień D pojawiają się dopiero następnej nocy)
export function lastDays(today: string, count = 7): string[] {
  return Array.from({ length: count }, (_, i) => new Date(Date.parse(today) - (i + 1) * 86400000).toISOString().slice(0, 10));
}

// Pobiera brakujące dni (pełny dzień to 96 pomiarów, w dni zmiany czasu 92 lub 100); zwraca liczbę błędów
export async function syncDays(days: string[], now: string, file = FILE): Promise<number> {
  const db = open(file);
  const counts = new Map<string, number>();
  try {
    for (const r of db.prepare("SELECT day, COUNT(*) AS n FROM pse_load GROUP BY day").all() as any[]) counts.set(r.day, Number(r.n));
  } finally {
    db.close();
  }
  let errors = 0;
  for (const day of days) {
    if ((counts.get(day) ?? 0) >= 92) continue;
    try {
      saveRows(await fetchDay(day), now, file);
    } catch (error) {
      console.error(error);
      errors++;
    }
  }
  return errors;
}

export type DaySummary = { day: string; count: number; avg: number; peak: number; peakPeriod: string; min: number; maxWind: number; maxPv: number };

export function summarize(rows: PseRow[]): DaySummary[] {
  const byDay = new Map<string, PseRow[]>();
  for (const r of rows) byDay.set(r.day, [...(byDay.get(r.day) ?? []), r]);
  return [...byDay.entries()].sort(([a], [b]) => b.localeCompare(a)).flatMap(([day, list]) => {
    const withDemand = list.filter((r) => r.demand !== null);
    if (withDemand.length === 0) return [];
    const peak = withDemand.reduce((a, b) => (b.demand! > a.demand! ? b : a));
    return [{
      day, count: list.length,
      avg: withDemand.reduce((s, r) => s + r.demand!, 0) / withDemand.length,
      peak: peak.demand!, peakPeriod: peak.period,
      min: Math.min(...withDemand.map((r) => r.demand!)),
      maxWind: Math.max(0, ...list.map((r) => r.wind ?? 0)),
      maxPv: Math.max(0, ...list.map((r) => r.pv ?? 0)),
    }];
  });
}