import path from "node:path";
// Historia przetargów w pliku SQLite (wbudowane w Node, nic nie trzeba instalować)
import { DatabaseSync } from "node:sqlite";
import fs, { mkdirSync } from "node:fs";
import { dirname, join } from "node:path";
import type { Notice, NoticeValue } from "./ted";

const FILE = process.env.GRID_ATLAS_DB || join(process.cwd(), "..", "..", "data", "grid-atlas.db");

function ensureSchema(db: any) {
  db.exec(`
    CREATE TABLE IF NOT EXISTS notices (
      id TEXT PRIMARY KEY,
      date TEXT,
      title TEXT,
      buyer TEXT,
      url TEXT,
      proc TEXT,
      kind TEXT,
      dl_type TEXT,
      value_amount REAL,
      value_cur TEXT,
      value_basis TEXT,
      codes_json TEXT,
      deadlines_json TEXT,
      earlier_json TEXT,
      seen TEXT
    );
  `);
}

export function saveHistory(notices: Notice[], now: string, file = FILE): { total: number; since: string } {
  if (file !== ":memory:") mkdirSync(dirname(file), { recursive: true });
  fs.mkdirSync(path.dirname(file), { recursive: true });
  const db = new DatabaseSync(file);
  ensureSchema(db);
  try {
    db.exec(`CREATE TABLE IF NOT EXISTS notices (
      id TEXT PRIMARY KEY, date TEXT, title TEXT, buyer TEXT, url TEXT,
      codes TEXT, deadlines TEXT, first_seen TEXT, last_seen TEXT)`);
    // Starsza baza nie ma kolumny z identyfikatorem postępowania: dodajemy ją, dane zostają
    if (!db.prepare("PRAGMA table_info(notices)").all().some((c: any) => c.name === "proc")) {
      db.exec("ALTER TABLE notices ADD COLUMN proc TEXT");
    }
    if (!db.prepare("PRAGMA table_info(notices)").all().some((c: any) => c.name === "kind")) {
      db.exec("ALTER TABLE notices ADD COLUMN kind TEXT");
    }
    if (!db.prepare("PRAGMA table_info(notices)").all().some((c: any) => c.name === "dl_type")) {
      db.exec("ALTER TABLE notices ADD COLUMN dl_type TEXT");
    }
    for (const [col, type] of [["value_amount", "REAL"], ["value_cur", "TEXT"], ["value_basis", "TEXT"]]) {
      if (!db.prepare("PRAGMA table_info(notices)").all().some((c: any) => c.name === col)) {
        db.exec(`ALTER TABLE notices ADD COLUMN ${col} ${type}`);
      }
    }
    // Nowe ogłoszenie dopisujemy, znane aktualizujemy (first_seen zostaje bez zmian)
    const save = db.prepare(`INSERT INTO notices (id, date, title, buyer, url, codes, deadlines, first_seen, last_seen, proc, kind, dl_type, value_amount, value_cur, value_basis)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
      ON CONFLICT(id) DO UPDATE SET date = excluded.date, title = excluded.title, buyer = excluded.buyer,
        url = excluded.url, codes = excluded.codes, deadlines = excluded.deadlines, last_seen = excluded.last_seen,
        proc = excluded.proc, kind = excluded.kind, dl_type = excluded.dl_type, value_amount = COALESCE(excluded.value_amount, value_amount), value_cur = COALESCE(excluded.value_cur, value_cur), value_basis = COALESCE(excluded.value_basis, value_basis)`);
    db.exec("BEGIN");
    for (const n of notices) {
      save.run(n.id, n.date, n.title, n.buyer, n.url, JSON.stringify(n.codes), JSON.stringify(n.deadlines), now, now, n.procedure ?? "", n.kind ?? "", n.deadlineType ?? "", n.value?.amount ?? null, n.value?.currency ?? null, n.value?.basis ?? null);
    }
    db.exec("COMMIT");
    const row = db.prepare("SELECT COUNT(*) AS total, MIN(first_seen) AS since FROM notices").get() as any;
    return { total: Number(row.total), since: String(row.since ?? "").slice(0, 10) };
  } finally {
    db.close();
  }
}

// Wszystko, co kiedykolwiek zapisaliśmy; "seen" = kiedy ostatnio widzieliśmy ogłoszenie w TED
export function loadHistory(file = FILE): (Notice & { seen: string })[] {
  if (file !== ":memory:" && !fs.existsSync(file)) return [];
  const db = new DatabaseSync(file);
  try {
    const hasTable = db.prepare("SELECT 1 FROM sqlite_master WHERE type = 'table' AND name = 'notices'").get();
    if (!hasTable) return [];
    return db.prepare("SELECT * FROM notices ORDER BY date DESC, id DESC").all().map((r: any) => ({
      id: r.id, date: r.date, title: r.title, buyer: r.buyer, url: r.url, procedure: r.proc ?? "", kind: r.kind ?? "", deadlineType: r.dl_type ?? "",
      value: r.value_amount != null ? { amount: Number(r.value_amount), currency: String(r.value_cur ?? "?"), basis: (r.value_basis ?? "total") as NoticeValue["basis"] } : undefined,
      codes: JSON.parse(r.codes), deadlines: JSON.parse(r.deadlines), seen: String(r.last_seen ?? "").slice(0, 10),
    }));
  } finally {
    db.close();
  }
}
// Alerty: "nieprzeczytane" = zapisane w bazie po ostatnim kliknięciu "Oznacz jako przeczytane".
// Dopóki nikt nie kliknął, za przeczytane uznajemy wszystko, co było w bazie od początku.
export function unreadIds(file = FILE): Set<string> {
  const db = new DatabaseSync(file);
  try {
    db.exec("CREATE TABLE IF NOT EXISTS meta (key TEXT PRIMARY KEY, value TEXT)");
    const stored = db.prepare("SELECT value FROM meta WHERE key = 'read_until'").get() as any;
    const since = stored?.value ?? (db.prepare("SELECT MIN(first_seen) AS m FROM notices").get() as any)?.m ?? "";
    return new Set(db.prepare("SELECT id FROM notices WHERE first_seen > ?").all(since).map((r: any) => String(r.id)));
  } finally {
    db.close();
  }
}

export function markAllRead(now: string, file = FILE): void {
  const db = new DatabaseSync(file);
  try {
    db.exec("CREATE TABLE IF NOT EXISTS meta (key TEXT PRIMARY KEY, value TEXT)");
    db.prepare("INSERT INTO meta VALUES ('read_until', ?) ON CONFLICT(key) DO UPDATE SET value = excluded.value").run(now);
  } finally {
    db.close();
  }
}