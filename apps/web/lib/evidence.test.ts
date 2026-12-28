import assert from "node:assert/strict";
import { describe, it } from "node:test";
import {
  buildDealEvidenceCard,
  serializeDealEvidenceCsv,
  serializeDealEvidenceJson,
} from "./evidence";
import type { InvestmentDeal } from "./origination";

function makeDeal(overrides: Partial<InvestmentDeal> = {}): InvestmentDeal {
  return {
    id: "deal-test-01",
    title: "=HYPERLINK(\"https://example.test\")",
    stage: "parcel_screening",
    tech: "bess",
    updatedAt: "2026-12-13",
    userNotes: "+cmd|'/C calc'!A0",
    gmina: {
      teryt: "146501",
      voivodeship: "mazowieckie",
      municipality: "Warszawa",
      demandTrendScore: 82,
      gridPressureScore: 64,
    },
    parcel: {
      cadastralId: "146501_1.0001.1/1",
      teryt: "146501",
      areaHa: 2.5,
      siteChecks: [
        { id: "chk-1", label: "MPZP", status: "completed" },
        { id: "chk-2", label: "PSE", status: "pending" },
      ],
    },
    milestones: [],
    ...overrides,
  } as InvestmentDeal;
}

describe("lib/evidence", () => {
  it("builds DealEvidenceCard with gmina scores, completeness ratio, and UTC stamp", () => {
    const checkedAt = "2026-12-28T14:04:00.000Z";
    const card = buildDealEvidenceCard(makeDeal(), checkedAt);

    assert.equal(card.dealId, "deal-test-01");
    assert.equal(card.checkedAt, checkedAt);
    assert.match(card.completenessLabel, /^\d+\/\d+$/);
    assert.ok(card.confirmedFacts.some((f) => f.includes("1/2")));
    assert.ok(card.modeledSignals.some((s) => s.includes("82/100")));
    assert.ok(card.modeledSignals.some((s) => s.includes("64/100")));
    assert.ok(card.missingEvidence.some((m) => m.includes("UTC")));
    assert.ok(card.missingEvidence.some((m) => m.includes("OSD/PSE")));
    assert.ok(card.missingEvidence.some((m) => m.includes("GUS/BDL")));
  });

  it("serializes JSON package and neutralizes CSV formula prefixes", () => {
    const card = buildDealEvidenceCard(makeDeal(), "2026-12-28T14:04:00.000Z");

    const parsed = JSON.parse(serializeDealEvidenceJson([card]));
    assert.equal(parsed.count, 1);
    assert.equal(parsed.items.length, 1);
    assert.equal(parsed.items[0].dealId, "deal-test-01");

    const csv = serializeDealEvidenceCsv([card]);
    assert.ok(csv.includes('"\'=HYPERLINK'));
    assert.ok(!csv.includes("\n=HYPERLINK;"));
  });
});
