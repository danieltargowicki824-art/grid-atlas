// Wyszukiwanie bez względu na wielkość liter i polskie znaki
export function fold(text: string): string {
  return text.toLocaleLowerCase("pl").normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/ł/g, "l");
}

// Przybliżony "rdzeń" słowa, żeby "Gliwice" znajdowało "Gliwicach" (bez pełnej polskiej fleksji)
export function stem(word: string): string {
  const w = fold(word);
  if (w.length < 5) return w;
  return w.slice(0, Math.max(4, w.length >= 8 ? w.length - 3 : w.length - 2));
}
export function matches(text: string, labels: string[], query: string, type: string): boolean {
  if (type && !labels.includes(type)) return false;
  const haystack = fold(`${text} ${labels.join(" ")}`);
  return fold(query).split(/\s+/).filter(Boolean).every((word) => haystack.includes(stem(word)));
}