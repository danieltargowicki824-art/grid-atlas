"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.writeGeoAudit = writeGeoAudit;
const node_fs_1 = __importDefault(require("node:fs"));
const node_path_1 = __importDefault(require("node:path"));
function resolveAuditPath() {
    if (process.env.GEO_AUDIT_PATH)
        return process.env.GEO_AUDIT_PATH;
    if (node_fs_1.default.existsSync("/data"))
        return "/data/geo-audit.json";
    return node_path_1.default.join(process.cwd(), ".geo-audit.json");
}
function writeGeoAudit(report) {
    const target = resolveAuditPath();
    try {
        node_fs_1.default.mkdirSync(node_path_1.default.dirname(target), { recursive: true });
        node_fs_1.default.writeFileSync(target, JSON.stringify(report, null, 2), "utf8");
    }
    catch {
        // Brak zapisu na dysku nie może wyłożyć importu ogłoszeń
    }
}
