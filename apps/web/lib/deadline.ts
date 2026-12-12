// Opis terminu składania ofert; daty w formacie RRRR-MM-DD
export function deadlineLabel(dates: string[], today: string, kind = "", type = ""): string {
  const word = type === "wnioski" ? "wniosków" : "ofert";
  const days = [...new Set(dates.map((d) => d.trim().slice(0, 10)).filter(Boolean))].sort();
  if (days.length === 0 && kind.startsWith("can")) return "Ogłoszenie o wyniku: postępowanie zakończone";
  if (days.length === 0 && kind === "compl") return "Ogłoszenie o zakończeniu realizacji umowy";
  if (days.length === 0) return "Termin ofert: brak w danych";
  const open = days.filter((d) => d >= today);
  if (open.length === 0) return `Termin ${word} minął: ${days[days.length - 1]}`;
  const left = Math.round((Date.parse(open[0]) - Date.parse(today)) / 86400000);
  const when = left === 0 ? "dziś" : `zostało dni: ${left}`;
  const lots = days.length > 1 ? ", różne terminy dla części" : "";
  return `Termin ${word}: ${open[0]} (${when}${lots})`;
}

// Postępowanie w toku: to nie ogłoszenie o wyniku i termin ofert jeszcze nie minął (lub go nie podano)
export function isActive(item: { deadlines: string[]; kind?: string }, today: string): boolean {
  if ((item.kind ?? "").startsWith("can") || item.kind === "compl") return false;
  const days = item.deadlines.map((d) => d.trim().slice(0, 10)).filter(Boolean);
  return days.length === 0 || days.some((d) => d >= today);
}
// Zostawia ogłoszenia z otwartym terminem, najpilniejsze na górze
export function onlyOpen<T extends { deadlines: string[] }>(items: T[], today: string): T[] {
  const next = (item: T) => item.deadlines.map((d) => d.trim().slice(0, 10)).filter(Boolean).filter((d) => d >= today).sort()[0];
  return items.filter((item) => next(item)).sort((a, b) => next(a).localeCompare(next(b)));
}