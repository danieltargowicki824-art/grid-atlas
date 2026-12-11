// Wyszukiwanie bez względu na wielkość liter i polskie znaki
export function fold(text: string): string {
  return text.toLocaleLowerCase("pl").normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/ł/g, "l");
}

export function matches(text: string, labels: string[], query: string, type: string): boolean {
  if (type && !labels.includes(type)) return false;
  const haystack = fold(`${text} ${labels.join(" ")}`);
  return fold(query).split(/\s+/).filter(Boolean).every((word) => haystack.includes(word));
}