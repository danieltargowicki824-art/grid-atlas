import test from "node:test";
import assert from "node:assert/strict";
import { demoDecision, isBlockedPath } from "./demo.ts";

const b64 = (s) => "Basic " + Buffer.from(s).toString("base64");
const on = { DEMO_MODE: "1", DEMO_PASSWORD: "tajnehaslo123" };

test("bez DEMO_MODE nic się nie zmienia", () => {
  assert.equal(demoDecision({}, "/pse", null), "pass");
  assert.equal(demoDecision({ DEMO_MODE: "0" }, "/projekty", null), "pass");
});
test("demo bez hasła w konfiguracji = blokada całości", () => {
  assert.equal(demoDecision({ DEMO_MODE: "1" }, "/", null), "misconfigured");
  assert.equal(demoDecision({ DEMO_MODE: "1", DEMO_PASSWORD: "krotkie" }, "/", null), "misconfigured");
});
test("bez hasła użytkownika prosi o logowanie, także na /pse", () => {
  assert.equal(demoDecision(on, "/", null), "login");
  assert.equal(demoDecision(on, "/pse", null), "login");
  assert.equal(demoDecision(on, "/", b64("x:zle")), "login");
  assert.equal(demoDecision(on, "/", "Basic !!!"), "login");
});
test("dobre hasło: zwykłe strony przechodzą, wrażliwe są zablokowane", () => {
  const ok = b64("test:tajnehaslo123");
  assert.equal(demoDecision(on, "/", ok), "pass");
  assert.equal(demoDecision(on, "/mapa", ok), "pass");
  for (const p of ["/pse", "/pse/", "/PSE", "/projekty", "/projekty/1", "/export", "/read", "/powiadomienia"]) {
    assert.equal(demoDecision(on, p, ok), "blocked", p);
  }
});
test("ścieżki podobne nie są blokowane", () => {
  assert.equal(isBlockedPath("/pseudo"), false);
  assert.equal(isBlockedPath("/mapa"), false);
});
