"use client";

import React from "react";
import type { DealEvidenceCard } from "../lib/evidence";

function formatCheckedAt(checkedAt: string): string {
  const parsed = new Date(checkedAt);
  if (Number.isNaN(parsed.getTime())) {
    return checkedAt;
  }
  return parsed.toISOString().replace("T", " ").slice(0, 19) + " UTC";
}

export function DealEvidencePanel({ card }: { card: DealEvidenceCard }) {
  return (
    <div
      style={{
        marginTop: 12,
        padding: 12,
        border: "1px solid #334155",
        borderRadius: 8,
        background: "#0f172a",
        color: "#e2e8f0",
        fontSize: 12,
      }}
    >
      <div
        style={{
          display: "flex",
          justifyContent: "space-between",
          flexWrap: "wrap",
          gap: 8,
          marginBottom: 8,
          fontWeight: 600,
        }}
      >
        <span>
          Audyt dowodów — {card.municipality} (TERYT {card.teryt})
        </span>
        <span>
          Kompletność: {card.completenessLabel} · Sprawdzono: {formatCheckedAt(card.checkedAt)}
        </span>
      </div>

      <div
        style={{
          display: "grid",
          gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))",
          gap: 10,
        }}
      >
        <div>
          <div style={{ color: "#4ade80", fontWeight: 600, marginBottom: 4 }}>Fakty ze źródła</div>
          <ul style={{ margin: 0, paddingLeft: 16 }}>
            {card.confirmedFacts.map((item, i) => (
              <li key={i}>{item}</li>
            ))}
          </ul>
        </div>

        <div>
          <div style={{ color: "#facc15", fontWeight: 600, marginBottom: 4 }}>Modele / szacunki</div>
          <ul style={{ margin: 0, paddingLeft: 16 }}>
            {card.modeledSignals.map((item, i) => (
              <li key={i}>{item}</li>
            ))}
          </ul>
        </div>

        <div>
          <div style={{ color: "#f87171", fontWeight: 600, marginBottom: 4 }}>Braki do decyzji</div>
          <ul style={{ margin: 0, paddingLeft: 16 }}>
            {card.missingEvidence.map((item, i) => (
              <li key={i}>{item}</li>
            ))}
          </ul>
        </div>
      </div>
    </div>
  );
}
