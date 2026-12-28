import fs from "node:fs";
import path from "node:path";

export type GeoAuditEntry = {
  id: string;
  buyer: string;
  title: string;
  municipality: string;
  source: string;
};

export type GeoAuditReport = {
  updatedAt: string;
  totalNotices: number;
  unmappedCount: number;
  samples: GeoAuditEntry[];
};

function resolveAuditPath(): string {
  if (process.env.GEO_AUDIT_PATH) return process.env.GEO_AUDIT_PATH;
  if (fs.existsSync("/data")) return "/data/geo-audit.json";
  return path.join(process.cwd(), ".geo-audit.json");
}

export function writeGeoAudit(report: GeoAuditReport): void {
  const target = resolveAuditPath();
  try {
    fs.mkdirSync(path.dirname(target), { recursive: true });
    fs.writeFileSync(target, JSON.stringify(report, null, 2), "utf8");
  } catch {
    // Brak zapisu na dysku nie może wyłożyć importu ogłoszeń
  }
}
