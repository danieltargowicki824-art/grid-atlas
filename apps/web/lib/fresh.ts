// "Nowe" = z ostatniego dnia publikacji na liście (w weekendy TED nie publikuje codziennie)
export function newestDate(items: { date: string }[]): string {
  return items.map((item) => item.date.trim()).filter(Boolean).sort().at(-1) ?? "";
}