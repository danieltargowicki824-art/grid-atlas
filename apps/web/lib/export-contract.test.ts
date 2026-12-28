import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import test from "node:test";

test("export route preserves PSE headers and audit columns", () => {
  const routePath = path.join(process.cwd(), "app", "export", "route.ts");
  const src = fs.readFileSync(routePath, "utf8");

  const requiredTokens = [
    "X-Grid-Pse-Status",
    "X-Grid-Pse-Latest-Day",
    "audit.location_source",
    "audit.scope",
    "audit.needs_review",
  ];

  const missing = requiredTokens.filter((token) => !src.includes(token));
  assert.deepEqual(missing, [], `Missing export audit tokens: ${missing.join(", ")}`);
});
