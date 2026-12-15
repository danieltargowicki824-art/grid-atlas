import fs from "node:fs";
import path from "node:path";
import { loadHistory } from "../apps/web/lib/db.ts";
import { classifyInvestment } from "../apps/web/lib/classify.ts";
import { guessLocation } from "../apps/web/lib/location.ts";
import { latestVersions } from "../apps/web/lib/versions.ts";
import { onlyOpen } from "../apps/web/lib/deadline.ts";

function parseArgs(argv: string[]) {
  let woj = "\u015bl\u0105skie";
  let out = "";
  for (let i = 0; i < argv.length; i++) {
    if (argv[i] === "--woj" && argv[i + 1]) woj = argv[++i];
    else if (argv[i] === "--out" && argv[i + 1]) out = argv[++i];
  }
  const slug = woj
    .toLowerCase()
    .normalize("NFD")
    .replace(/\p{Diacritic}/gu, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "") || "wszystkie";
  const outPath = out || path.join("C:\\GRID-ATLAS\\data", `raport-demo-ted-${slug}.md`);
  return { woj, outPath };
}

const WOJ_ALIASES: Record<string, string> = {
  "slaskie": "\u015bl\u0105skie",
  "\u015bl\u0105skie": "\u015bl\u0105skie",
  "wielkopolskie": "wielkopolskie",
  "mazowieckie": "mazowieckie",
  "dolnoslaskie": "dolno\u015bl\u0105skie",
  "dolno\u015bl\u0105skie": "dolno\u015bl\u0105skie",
  "zachodniopomorskie": "zachodniopomorskie",
  "pomorskie": "pomorskie",
  "podlaskie": "podlaskie",
  "lubelskie": "lubelskie",
  "lodzkie": "\u0142\u00f3dzkie",
  "\u0142\u00f3dzkie": "\u0142\u00f3dzkie",
  "opolskie": "opolskie",
  "wszystkie": "wszystkie",
};

function resolveWoj(raw: string): string {
  const key = raw.trim().toLowerCase();
  return WOJ_ALIASES[key] ?? raw.trim();
}

const { woj: rawWoj, outPath } = parseArgs(process.argv.slice(2));
const targetWoj = resolveWoj(rawWoj);
const today = new Date().toISOString().slice(0, 10);
const unique = latestVersions(loadHistory());
const openIds = new Set(onlyOpen(unique, today).map((n) => n.id));

type Row = {
  id: string;
  date: string;
  deadline: string;
  municipality: string;
  buyer: string;
  confidence: string;
  title: string;
};

const openRows: Row[] = [];
const otherRows: Row[] = [];

for (const n of unique) {
  const title = String(n.title ?? "");
  const buyer = String(n.buyer ?? "");
  const codes = Array.isArray(n.codes) ? n.codes : [];
  const cls = classifyInvestment(title, codes);
  if (cls.sector !== "Energetyka") continue;

  const loc = guessLocation(title, buyer);
  const woj = loc?.voivodeship || "nieokre\u015blone";
  if (targetWoj !== "wszystkie" && woj !== targetWoj) continue;

  const row: Row = {
    id: n.id,
    date: n.date,
    deadline: Array.isArray(n.deadlines) ? String(n.deadlines[0] ?? "").slice(0, 10) : "",
    municipality: loc?.municipality || "nieokre\u015blona",
    buyer,
    confidence: cls.confidence,
    title,
  };

  if (openIds.has(n.id)) openRows.push(row);
  else otherRows.push(row);
}

const fmtTable = (list: Row[]) => [
  "| ID TED | Publ. | Termin | Gmina | Zamawiaj\u0105cy | Pewno\u015b\u0107 | Zakres |",
  "| --- | --- | --- | --- | --- | --- | --- |",
  ...list.map(
    (r) =>
      `| ${r.id} | ${r.date} | ${r.deadline} | ${r.municipality} | ${r.buyer} | ${r.confidence} | ${r.title.replace(/\|/g, "\\|")} |`
  ),
];

const labelWoj = targetWoj === "wszystkie" ? "Wszystkie wojew\u00f3dztwa" : `Wojew\u00f3dztwo ${targetWoj}`;

const md = [
  `# Raport demonstracyjny TED \u2014 ${labelWoj} (Energetyka)`,
  "",
  `- Data wygenerowania: ${today}`,
  `- \u0179r\u00f3d\u0142o danych: TED (Tenders Electronic Daily), baza lokalna \`grid-atlas.db\` (${unique.length} unikalnych og\u0142osze\u0144, \u0142\u0105cznie ${openRows.length + otherRows.length} dopasowanych w tym wycinku)`,
  "- Status klasyfikacji i lokalizacji: dopasowanie automatyczne (hipoteza na podstawie tytu\u0142u, kod\u00f3w CPV i zamawiaj\u0105cego) \u2014 przed decyzj\u0105 ofertow\u0105 wymaga weryfikacji w dokumentacji post\u0119powania.",
  "",
  `## 1. Og\u0142oszenia otwarte (${openRows.length})`,
  "",
  ...(openRows.length
    ? fmtTable(openRows)
    : ["Brak otwartych og\u0142osze\u0144 w tym wycinku na dzie\u0144 wygenerowania raportu."]),
  "",
  `## 2. Pozosta\u0142e w bazie — po terminie lub brak daty (${otherRows.length})`,
  "",
  ...(otherRows.length ? fmtTable(otherRows) : ["Brak dodatkowych pozycji."]),
  "",
].join("\n");

fs.mkdirSync(path.dirname(outPath), { recursive: true });
fs.writeFileSync(outPath, md, "utf8");
console.log(JSON.stringify({ outPath, woj: targetWoj, otwarte: openRows.length, pozostale: otherRows.length }));