import assert from "node:assert/strict";
import { describe, it } from "node:test";

const MOJIBAKE_PATTERN = /(?:Ã[\u0080-\u00FF]|Ä[\u0080-\u00FF]|Ĺ[\u0080-\u017F]|Â[\u0080-\u00FF]|â€[\u0080-\u00FF]|\uFFFD)/;

export function assertCleanUtf8Text(value: string, context = "text"): void {
  assert.equal(
    MOJIBAKE_PATTERN.test(value),
    false,
    `Detected mojibake sequence in ${context}: ${value.slice(0, 120)}`
  );
}

describe("encoding guard", () => {
  it("accepts clean Polish UTF-8 strings", () => {
    assert.doesNotThrow(() => {
      assertCleanUtf8Text("Nie udało się pobrać danych z TED.", "502");
      assertCleanUtf8Text("Województwo śląskie • TERYT • Łączna moc", "csv");
    });
  });

  it("rejects common mojibake sequences", () => {
    const broken = Buffer.from("Nie udało się pobrać danych z TED.", "utf8").toString("latin1");
    assert.throws(() => {
      assertCleanUtf8Text(broken, "502");
    });
  });
});
