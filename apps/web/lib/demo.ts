// Tryb demo: gdy DEMO_MODE=1, aplikacja jest chroniona hasłem
// i nie pokazuje stron z danymi prywatnymi lub o niepotwierdzonej licencji.
// Gdy DEMO_MODE nie jest ustawione, nic się nie zmienia.

export const DEMO_BLOCKED = ["/pse", "/projekty", "/export", "/read", "/powiadomienia"];

export type DemoEnv = { DEMO_MODE?: string; DEMO_PASSWORD?: string };
export type DemoDecision = "pass" | "blocked" | "login" | "misconfigured";

export function isBlockedPath(pathname: string): boolean {
  const p = pathname.toLowerCase().replace(/\/+$/, "") || "/";
  return DEMO_BLOCKED.some((b) => p === b || p.startsWith(b + "/"));
}

function samePassword(a: string, b: string): boolean {
  if (a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i++) diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return diff === 0;
}

export function checkBasicAuth(header: string | null | undefined, password: string): boolean {
  if (!header || !header.startsWith("Basic ")) return false;
  try {
    const decoded = atob(header.slice(6).trim());
    const i = decoded.indexOf(":");
    if (i < 0) return false;
    return samePassword(decoded.slice(i + 1), password);
  } catch {
    return false;
  }
}

export function demoDecision(env: DemoEnv, pathname: string, authHeader?: string | null): DemoDecision {
  if (env.DEMO_MODE !== "1") return "pass";
  const password = env.DEMO_PASSWORD ?? "";
  if (password.length < 8) return "misconfigured";
  if (!checkBasicAuth(authHeader, password)) return "login";
  if (isBlockedPath(pathname)) return "blocked";
  return "pass";
}