// Opis terminu składania ofert; daty w formacie RRRR-MM-DD
export function deadlineLabel(dates: string[], today: string): string {
  const days = [...new Set(dates.map((d) => d.slice(0, 10)))].sort();
  if (days.length === 0) return "Termin ofert: brak w danych";
  const open = days.filter((d) => d >= today);
  if (open.length === 0) return `Termin ofert minął: ${days[days.length - 1]}`;
  const left = Math.round((Date.parse(open[0]) - Date.parse(today)) / 86400000);
  const when = left === 0 ? "dziś" : `zostało dni: ${left}`;
  const lots = days.length > 1 ? ", różne terminy dla części" : "";
  return `Termin ofert: ${open[0]} (${when}${lots})`;
}