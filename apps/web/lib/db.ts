// Historia przetargów w pliku SQLite (wbudowane w Node, nic nie trzeba instalować)
import { DatabaseSync } from "node:sqlite";
import { mkdirSync } from "node:fs";
import { dirname, join } from "node:path";
import type { Notice } from "./ted";

const FILE = join(process.cwd(), "..", "..", "data", "grid-atlas.db");

export function saveHistory(notices: Notice[], now: string, file = FILE): { total: number; since: string } {
  if (file !== ":memory:") mkdirSync(dirname(file), { recursive: true });
  const db = new DatabaseSync(file);
  try {
    db.exec(`CREATE TABLE IF NOT EXISTS notices (
      id TEXT PRIMARY KEY, date TEXT, title TEXT, buyer TEXT, url TEXT,
      codes TEXT, deadlines TEXT, first_seen TEXT, last_seen TEXT)`);
    // Nowe ogłoszenie dopisujemy, znane aktualizujemy (first_seen zostaje bez zmian)
    const save = db.prepare(`INSERT INTO notices VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
      ON CONFLICT(id) DO UPDATE SET date = excluded.date, title = excluded.title, buyer = excluded.buyer,
        url = excluded.url, codes = excluded.codes, deadlines = excluded.deadlines, last_seen = excluded.last_seen`);
    for (const n of notices) {
      save.run(n.id, n.date, n.title, n.buyer, n.url, JSON.stringify(n.codes), JSON.stringify(n.deadlines), now, now);
    }
    const row = db.prepare("SELECT COUNT(*) AS total, MIN(first_seen) AS since FROM notices").get() as any;
    return { total: Number(row.total), since: String(row.since ?? "").slice(0, 10) };
  } finally {
    db.close();
  }
}
// Wszystko, co kiedykolwiek zapisaliśmy; "seen" = kiedy ostatnio widzieliśmy ogłoszenie w TED
export function loadHistory(file = FILE): (Notice & { seen: string })[] {
  const db = new DatabaseSync(file);
  try {
    return db.prepare("SELECT * FROM notices ORDER BY date DESC, id DESC").all().map((r: any) => ({
      id: r.id, date: r.date, title: r.title, buyer: r.buyer, url: r.url,
      codes: JSON.parse(r.codes), deadlines: JSON.parse(r.deadlines), seen: r.last_seen.slice(0, 10),
    }));
  } finally {
    db.close();
  }
}
