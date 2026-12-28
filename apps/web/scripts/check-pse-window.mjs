import fs from "node:fs";
import path from "node:path";
import { DatabaseSync } from "node:sqlite";

const dbArgIndex = process.argv.indexOf("--db");
const dbPath =
  dbArgIndex !== -1 && process.argv[dbArgIndex + 1]
    ? process.argv[dbArgIndex + 1]
    : path.resolve(process.cwd(), "../../data/grid-atlas.db");

const maxAgeDaysArg = process.argv.indexOf("--max-age-days");
const maxAgeDays =
  maxAgeDaysArg !== -1 && process.argv[maxAgeDaysArg + 1]
    ? Number(process.argv[maxAgeDaysArg + 1])
    : 2;

if (!fs.existsSync(dbPath)) {
  console.error(`MISSING_DB path=${dbPath}`);
  process.exit(1);
}

const db = new DatabaseSync(dbPath, { open: true });
const row = db
  .prepare(
    `SELECT MAX(day) AS latest_day, MAX(fetched_at) AS latest_fetched_at, COUNT(*) AS rows_count
     FROM pse_load`
  )
  .get();

const latestDay = row?.latest_day ?? null;
if (!latestDay) {
  console.error("PSE_EMPTY no rows in pse_load");
  process.exit(2);
}

const todayUtc = new Date().toISOString().slice(0, 10);
const ageDays = Math.floor(
  (Date.parse(`${todayUtc}T00:00:00Z`) - Date.parse(`${latestDay}T00:00:00Z`)) /
    86_400_000
);

const status = ageDays > maxAgeDays ? "stale_window" : "fresh";
console.log(
  JSON.stringify({
    status,
    latestDay,
    latestFetchedAt: row.latest_fetched_at ?? null,
    todayUtc,
    ageDays,
    maxAgeDays,
    rowsCount: row.rows_count,
  })
);

process.exit(status === "stale_window" ? 2 : 0);
