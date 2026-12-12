// CSV dla polskiego Excela: średniki i znacznik UTF-8.
// Apostrof blokuje potraktowanie tekstu z zewnątrz jako formuły.
export function toCsv(rows: string[][]): string {
  const cell = (value: string) => {
    const raw = String(value ?? "");
    const safe = /^[=+\-@\t\r]/.test(raw.trimStart()) ? `'${raw}` : raw;
    return `"${safe.replace(/"/g, '""')}"`;
  };
  return "\uFEFF" + rows.map((row) => row.map(cell).join(";")).join("\r\n");
}