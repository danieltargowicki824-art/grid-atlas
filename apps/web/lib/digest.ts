// Gotowa wiadomość z nowymi przetargami (na razie tylko do podglądu, nic nie jest wysyłane)
import type { Classification } from "./classify";
import type { Notice } from "./ted";

// Funkcje pomocnicze podajemy z zewnątrz (tak samo działa to w testach i w aplikacji)
export type Helpers = {
  latestVersions: (items: any[]) => Notice[];
  deadlineLabel: (dates: string[], today: string, kind?: string, type?: string) => string;
  isActive: (n: any, today: string) => boolean;
  classifyInvestment?: (title: string, codes?: string[]) => Classification;
};

export function buildDigest(items: Notice[], unread: Set<string>, today: string, h: Helpers): { subject: string; body: string; count: number } {
  const fresh = h.latestVersions(items).filter((n) => unread.has(n.id) || (n.earlier ?? []).some((e) => unread.has(e.id)));
  const lines = fresh.map((n) => {
    const open = h.isActive(n, today) ? "" : " [zakończone]";
    const cls = h.classifyInvestment?.(n.title, n.codes);
    const metaTag = cls
      ? `\n  Sektor: ${cls.sector} (pewność: ${cls.confidence}${cls.needsReview ? ", do sprawdzenia" : ""})`
      : "";
    return `- ${n.title}${open}${metaTag}\n  Zamawiający: ${n.buyer || "brak danych"}\n  ${h.deadlineLabel(n.deadlines, today, n.kind ?? "", n.deadlineType ?? "")}\n  ${n.url}`;
  });
  const subject = fresh.length === 0 ? "GRID ATLAS: brak nowych przetargów" : `GRID ATLAS: nowe przetargi (${fresh.length})`;
  const body = fresh.length === 0
    ? "Od ostatniego sprawdzenia nie pojawiło się nic nowego."
    : `Nowe przetargi od ostatniego sprawdzenia (${fresh.length}):\n\n${lines.join("\n\n")}\n\nŹródło: TED (ted.europa.eu). Dane pobrane ${today}.`;
  return { subject, body, count: fresh.length };
}