import test from "node:test";
import assert from "node:assert/strict";
import { newestDate } from "./fresh.ts";

test("znajduje ostatni dzień publikacji", () => {
  assert.equal(newestDate([{ date: "2026-12-09" }, { date: "2026-12-11" }, { date: "2026-12-10" }]), "2026-12-11");
  assert.equal(newestDate([]), "");
});
test("pomija puste i spacyjowe daty", () => {
  assert.equal(newestDate([{ date: "" }, { date: "   " }, { date: "2026-12-11" }]), "2026-12-11");
  assert.equal(newestDate([{ date: "" }, { date: "  " }]), "");
});
