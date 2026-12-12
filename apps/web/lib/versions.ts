// Łączy wpisy tego samego postępowania (pole TED "procedure-identifier"): zostaje najnowszy,
// starsze są dostępne jako linki. Wpisy bez identyfikatora zostają osobno.
import type { Notice } from "./ted";

export function latestVersions<T extends Notice>(items: T[]): T[] {
  const groups = new Map<string, T[]>();
  for (const item of items) {
    const proc = String(item.procedure ?? "").trim();
    const id = String(item.id ?? "").trim();
    const key = proc || id;
    groups.set(key, [...(groups.get(key) ?? []), item]);
  }
  const age = (n: Notice) => `${n.date} ${String(n.id ?? "").trim().padStart(14, "0")}`;
  return [...groups.values()].map((group) => {
    const [latest, ...older] = [...group].sort((a, b) => age(b).localeCompare(age(a)));
    return { ...latest, earlier: older.map(({ id, url }) => ({ id, url })) };
  });
}