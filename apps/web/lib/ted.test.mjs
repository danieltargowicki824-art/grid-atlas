import test from "node:test";
import assert from "node:assert/strict";
import http from "node:http";

const TOTAL = 600;
let failPage = 0;
const seen = [];
const server = http.createServer((req, res) => {
  let body = "";
  req.on("data", (c) => (body += c));
  req.on("end", () => {
    const { page, limit } = JSON.parse(body);
    seen.push({ page, limit });
    if (page === failPage) {
      res.writeHead(500);
      return res.end("boom");
    }
    const from = (page - 1) * limit;
    const notices = [];
    for (let i = from; i < Math.min(from + limit, TOTAL); i++) {
      notices.push({ "publication-number": `${i}-2026`, "publication-date": "2026-12-10Z", "notice-title": { pol: `Przetarg ${i}` }, "buyer-name": { pol: ["Gmina"] }, "classification-cpv": ["45231400"] });
    }
    res.writeHead(200, { "Content-Type": "application/json" });
    res.end(JSON.stringify({ notices }));
  });
});
await new Promise((r) => server.listen(0, r));
process.env.TED_API_URL = `http://127.0.0.1:${server.address().port}/search`;
const { getNotices } = await import("./ted.ts");

test("pobiera kilka stron po 250 i zachowuje kolejność", async () => {
  failPage = 0;
  seen.length = 0;
  const n = await getNotices({ force: true });
  assert.equal(n.length, TOTAL);
  assert.equal(n[0].id, "0-2026");
  assert.equal(n[599].id, "599-2026");
  assert.ok(seen.every((s) => s.limit === 250));
  assert.deepEqual(seen.map((s) => s.page).sort(), [1, 2, 3, 4]);
});

test("nieudana późniejsza strona: zostaje to, co pobrano przed nią", async () => {
  failPage = 3;
  const n = await getNotices({ force: true });
  assert.equal(n.length, 500);
  assert.equal(n[499].id, "499-2026");
});

test("nieudana pierwsza strona: błąd", async () => {
  failPage = 1;
  await assert.rejects(getNotices({ force: true }), /HTTP 500/);
});

test("druga prośba w ciągu 10 minut korzysta z pamięci podręcznej", async () => {
  failPage = 0;
  await getNotices({ force: true });
  seen.length = 0;
  const n = await getNotices();
  assert.equal(n.length, TOTAL);
  assert.equal(seen.length, 0);
});

test("wymuszone pobranie nie ukrywa błędu TED", async () => {
  failPage = 0;
  await getNotices({ force: true });
  failPage = 1;
  const wynik = await getNotices({ force: true }).catch((e) => e);
  assert.ok(wynik instanceof Error);
});

test.after(() => server.close());