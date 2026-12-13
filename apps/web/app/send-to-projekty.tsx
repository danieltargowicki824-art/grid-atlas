"use client";

import React, { useState } from "react";
import Link from "next/link";
import type { InvestmentDeal, TechKind } from "../lib/origination";

const STORAGE_KEY = "grid_atlas_origination_deals_v1";

export function SendToProjektyButton({
  noticeId,
  title,
  buyer,
  url,
  date,
  voivodeship,
  municipality,
  cpvTypes,
}: {
  noticeId: string;
  title: string;
  buyer: string;
  url: string;
  date: string;
  voivodeship?: string;
  municipality?: string;
  cpvTypes?: string[];
}) {
  const [added, setAdded] = useState(false);

  function inferTech(): TechKind {
    const joined = `${title} ${(cpvTypes ?? []).join(" ")}`.toLowerCase();
    if (joined.includes("magazyn") || joined.includes("bess") || joined.includes("mee")) {
      return "bess";
    }
    if (joined.includes("fotowolta") || joined.includes("pv") || joined.includes("oze")) {
      return "pv";
    }
    return "bess";
  }

  function handleSend() {
    const cleanMuni =
      municipality && !municipality.toLowerCase().includes("nieokre")
        ? municipality.trim()
        : "do uzupełnienia";
    const cleanWoj =
      voivodeship && !voivodeship.toLowerCase().includes("nieokre")
        ? voivodeship.trim()
        : "nieokreślone";
    const tech = inferTech();
    const nowDay = "2026-12-13";

    const newDeal: InvestmentDeal = {
      id: `deal-ted-${noticeId}-${Date.now()}`,
      title: `${title} (TED ${noticeId})`,
      tech,
      stage: "signal_watch",
      gmina: {
        municipality: cleanMuni,
        voivodeship: cleanWoj,
        demandTrendScore: 50,
        gridPressureScore: 50,
        largeLoadSignals: [],
        recentTenderCount: 1,
        updatedAt: nowDay,
      },
      parcel: {
        id: `parcel-ted-${noticeId}-${Date.now()}`,
        municipality: cleanMuni,
        voivodeship: cleanWoj,
        transactionMode: "both",
        ownerKind: "other",
        techFit: {
          pv: tech === "pv" ? "verify" : "unknown",
          wind: "unknown",
          bess: tech === "bess" ? "verify" : "unknown",
        },
        siteChecks: [
          {
            id: `sc-${Date.now()}-1`,
            kind: "soil_geotech",
            label: "Wstępne próby gleby / warunki gruntu (do ustalenia działki)",
            status: "planned",
          },
        ],
        sourceUrl: url,
        fact: {
          source: `TED ${noticeId} (${buyer})`,
          observedAt: date || nowDay,
          confidence: "raw_signal",
        },
      },
      grid: {
        id: `grid-ted-${noticeId}-${Date.now()}`,
        operator: "OSD",
        direction: tech === "bess" ? "bidirectional" : "generation",
        queueRisk: "unknown",
        milestones: [
          {
            id: `gm-${Date.now()}-1`,
            label: "Weryfikacja zakresu przetargu / lokalizacji / przyłącza",
            completed: false,
          },
        ],
        fact: {
          source: `TED ${noticeId}`,
          observedAt: date || nowDay,
          confidence: "raw_signal",
        },
      },
      offtake: {
        id: `off-ted-${noticeId}-${Date.now()}`,
        tech,
        curtailmentRisk: "unknown",
        options: [
          {
            channel: tech === "bess" ? "capacity_market" : "cpps_direct_line",
            label: "Wariant sprzedaży do określenia przez inwestora",
            counterpartiesNearby: buyer ? [buyer] : [],
            summary: `Przeniesiono z ogłoszenia TED nr ${noticeId}.`,
          },
        ],
        fact: {
          source: `TED ${noticeId}`,
          observedAt: date || nowDay,
          confidence: "raw_signal",
        },
      },
      pillars: {
        land: { status: "verify", summary: "Do weryfikacji w terenie", facts: [] },
        permitting: { status: "verify", summary: "Do sprawdzenia w dokumentach", facts: [] },
        grid: { status: "verify", summary: "Do sprawdzenia warunki przyłączeniowe", facts: [] },
        offtake: { status: "verify", summary: "Do określenia modelu sprzedaży", facts: [] },
      },
      userNotes: `Źródło TED: ${url} (zamawiający: ${buyer}, publikacja: ${date}). Zweryfikować trop lokalizacji i zakres własnymi siłami.`,
      updatedAt: nowDay,
    };

    try {
      const raw = window.localStorage.getItem(STORAGE_KEY);
      const existing = raw ? JSON.parse(raw) : [];
      const list = Array.isArray(existing) ? [newDeal, ...existing] : [newDeal];
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(list));
      setAdded(true);
    } catch {
      // ignorujemy błędy localStorage
    }
  }

  if (added) {
    return (
      <span style={{ display: "inline-flex", gap: 8, alignItems: "center", fontSize: 12 }}>
        <strong style={{ color: "#34d399" }}>Dodano do /projekty</strong>
        <Link href="/projekty" style={{ color: "#7dd3fc" }}>
          Otwórz stół
        </Link>
      </span>
    );
  }

  return (
    <button
      type="button"
      onClick={handleSend}
      style={{
        marginLeft: 8,
        padding: "2px 8px",
        borderRadius: 5,
        border: "1px solid #38bdf8",
        background: "#102642",
        color: "#bae6fd",
        fontSize: 12,
        fontWeight: 600,
        cursor: "pointer",
      }}
    >
      + Do /projekty
    </button>
  );
}