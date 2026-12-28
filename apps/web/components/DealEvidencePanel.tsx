"use client";

import React from "react";
import {
  serializeDealEvidenceCsv,
  serializeDealEvidenceJson,
  type DealEvidenceCard,
} from "../lib/evidence";

function formatCheckedAt(checkedAt: string): string {
  if (!checkedAt || !checkedAt.trim()) {
    return "brak";
  }
  const parsed = new Date(checkedAt);
  if (Number.isNaN(parsed.getTime())) {
    return checkedAt;
  }
  return parsed.toISOString().replace("T", " ").slice(0, 19) + " UTC";
}

function downloadFile(filename: string, content: string, mimeType: string) {
  const blob = new Blob([content], { type: mimeType });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

export function DealEvidencePanel({
  card,
  onRefreshRegistry,
}: {
  card: DealEvidenceCard;
  onRefreshRegistry?: (source: "MPZP/WZ" | "OSD/PSE" | "GUS/BDL", summary: string) => void;
}) {
  const handleExportJson = () => {
    downloadFile(
      `evidence-${card.dealId}-${card.teryt}.json`,
      serializeDealEvidenceJson([card]),
      "application/json;charset=utf-8"
    );
  };

  const handleExportCsv = () => {
    downloadFile(
      `evidence-${card.dealId}-${card.teryt}.csv`,
      serializeDealEvidenceCsv([card]),
      "text/csv;charset=utf-8"
    );
  };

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
          alignItems: "center",
          flexWrap: "wrap",
          gap: 8,
          marginBottom: 8,
          fontWeight: 600,
        }}
      >
        <span>
          Audyt dowodów — {card.municipality} (TERYT {card.teryt})
        </span>
        <div style={{ display: "flex", alignItems: "center", gap: 8, flexWrap: "wrap" }}>
          <span>
            Kompletność: {card.completenessLabel}
            {card.lookupObservations ? (
              <>
                <span className="ml-2 text-xs text-slate-500">
                  brak:{" "}
                  {Object.values(card.lookupObservations).filter((o) => o?.status === "brak_danych").length}
                </span>
                <span className="ml-2 text-xs text-amber-700">
                  estymacja:{" "}
                  {Object.values(card.lookupObservations).filter((o) => o?.status === "estymacja").length}
                </span>
              </>
            ) : null} · Sprawdzono: {formatCheckedAt(card.checkedAt)}
          </span>
          <button
            type="button"
            onClick={handleExportJson}
            style={{
              padding: "3px 8px",
              borderRadius: 6,
              border: "1px solid #475569",
              background: "#1e293b",
              color: "#f8fafc",
              fontSize: 11,
              cursor: "pointer",
            }}
          >
            JSON
          </button>
          <button
            type="button"
            onClick={handleExportCsv}
            style={{
              padding: "3px 8px",
              borderRadius: 6,
              border: "1px solid #475569",
              background: "#1e293b",
              color: "#f8fafc",
              fontSize: 11,
              cursor: "pointer",
            }}
          >
            CSV
          </button>
        </div>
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
