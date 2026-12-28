"use client";

import {
  loadRegistryCacheFromStorage,
  REGISTRY_DEFAULT_TTL_MS,
  saveRegistryCacheToStorage,
  upsertRegistryCacheEntry,
  type RegistryCacheStore,
} from "../../lib/registryCache";

import { buildMapHref, detectDealSource, matchesAllSourcesQuery } from "../../lib/projekty-sources";
import { CopyDealSummaryButton } from "../../components/CopyDealSummaryButton";
import { DealAttentionBadge, LocationConfidenceBadge } from "../../components/DealStatusBadges";
import { buildDealEvidenceCard, serializeDealEvidenceCsv, serializeDealEvidenceJson } from "../../lib/evidence";
import { DealEvidencePanel } from "../../components/DealEvidencePanel";
import React, { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import {
  filterDealsByTechAndStage,
  getBlockedPillars,
  getPendingMilestones,
  getPendingSiteChecks,
  type ConditionStatus,
  type DealStage,
  type InvestmentDeal,
  type SiteCheckStatus,
  type TechKind,
} from "../../lib/origination";
import { VOIVODESHIPS_PL } from "../../lib/voivodeships";
import { resolveNoticeLocationAudit } from "../../lib/location-guards";

const STAGE_LABELS: Record<DealStage, string> = {
  signal_watch: "Obserwacja sygnału",
  parcel_screening: "Selekcja działki",
  land_negotiation: "Rozmowy o gruncie",
  grid_filing: "Dokumenty i przyłącze",
  offtake_structuring: "Sprzedaż energii / offtake",
  on_hold: "Wstrzymany",
  passed: "Odłożony / rezygnacja",
};

const TECH_LABELS: Record<TechKind, string> = {
  pv: "PV",
  wind: "Wiatr",
  bess: "BESS",
};

const CONDITION_LABELS: Record<ConditionStatus, string> = {
  met: "Spełniony",
  verify: "Do weryfikacji",
  blocked: "Blokada",
  unknown: "Brak danych",
};

const SITE_CHECK_LABELS: Record<SiteCheckStatus, string> = {
  planned: "Zaplanowane",
  in_progress: "W toku",
  completed: "Wykonane",
  issue_found: "Uwagi / ryzyko",
};

const INITIAL_DEALS: InvestmentDeal[] = [
  {
    id: "deal-bess-01",
    title: "BESS 60 MW — węzeł północny i strefa przemysłowa",
    tech: "bess",
    stage: "grid_filing",
    gmina: {
      teryt: "3213042",
      municipality: "Malechowo",
      voivodeship: "zachodniopomorskie",
      demandTrendScore: 76,
      gridPressureScore: 71,
      largeLoadSignals: ["Rozbudowa linii / GPZ", "Odbiór przemysłowy w regionie"],
      recentTenderCount: 5,
      updatedAt: "2026-12-13",
    },
    parcel: {
      id: "parcel-01",
      teryt: "3213042",
      municipality: "Malechowo",
      voivodeship: "zachodniopomorskie",
      cadastralId: "obręb 0004, dz. 118/2",
      areaHa: 2.1,
      soilClass: "RIVb / RV",
      transactionMode: "lease",
      ownerKind: "private",
      leaseRatePlnHaYear: 14000,
      techFit: {
        pv: "verify",
        wind: "blocked",
        bess: "met",
      },
      siteChecks: [
        {
          id: "sc-101",
          kind: "soil_geotech",
          label: "Wstępne próby gleby i odwierty pod fundamenty kontenerów BESS",
          status: "in_progress",
          note: "Zlecone 4 sondowania wstępne",
        },
        {
          id: "sc-102",
          kind: "water_table",
          label: "Pomiar poziomu wód gruntowych i chłonności gruntu",
          status: "planned",
        },
        {
          id: "sc-103",
          kind: "access_grid_walk",
          label: "Wizja lokalna: dojazd ciężki i trasa kablowa do GPZ",
          status: "completed",
          performedAt: "2026-12-09",
        },
      ],
      fact: {
        source: "Oferta dzierżawy gruntu (dane przykładowe do uzupełnienia)",
        observedAt: "2026-12-11",
        confidence: "raw_signal",
        note: "Wymaga potwierdzenia w KW i MPZP/WZ.",
      },
    },
    grid: {
      id: "grid-01",
      substationName: "GPZ w rejonie północnym",
      operator: "OSD",
      direction: "bidirectional",
      queueRisk: "verify",
      milestones: [
        {
          id: "gm-1",
          label: "Warunkowa umowa dzierżawy (uzależniona od warunków przyłączenia)",
          completed: true,
        },
        {
          id: "gm-2",
          label: "Wniosek o określenie warunków przyłączenia (odbiór + wprowadzanie)",
          dueDate: "2027-01-25",
          completed: false,
        },
        {
          id: "gm-3",
          label: "Weryfikacja MPZP / WZ i wymogów środowiskowych",
          completed: false,
        },
      ],
      fact: {
        source: "Harmonogram własny inwestora",
        observedAt: "2026-12-13",
        confidence: "estimated",
      },
    },
    offtake: {
      id: "off-01",
      tech: "bess",
      curtailmentRisk: "verify",
      storageColocationHelpful: true,
      options: [
        {
          channel: "capacity_market",
          label: "Rynek mocy + arbitraż dobowy / usługi systemowe",
          counterpartiesNearby: ["Odbiorcy lokalni w powiecie"],
          summary: "Do porównania z kontraktami elastyczności i cenami godzinowymi.",
        },
      ],
      fact: {
        source: "Zestawienie profili rynkowych (szacunek)",
        observedAt: "2026-12-12",
        confidence: "estimated",
      },
    },
    pillars: {
      land: {
        status: "verify",
        summary: "Dzierżawa 2,1 ha; próby gleby w toku",
        facts: [],
      },
      permitting: {
        status: "verify",
        summary: "Do potwierdzenia w dokumentach planistycznych gminy",
        facts: [],
      },
      grid: {
        status: "verify",
        summary: "Przygotowanie wniosku przyłączeniowego i kontrola terminów",
        facts: [],
      },
      offtake: {
        status: "verify",
        summary: "Porównanie scenariuszy cenowych i elastyczności",
        facts: [],
      },
    },
    userNotes:
      "Sprawdzić wynik prób gleby przed wpłatą zaliczki na warunki przyłączenia.",
    updatedAt: "2026-12-13",
  },
  {
    id: "deal-pv-02",
    title: "Farma PV + wariant cPPA przy rosnącym zapotrzebowaniu",
    tech: "pv",
    stage: "parcel_screening",
    gmina: {
      teryt: "2261011",
      municipality: "Gdańsk",
      voivodeship: "pomorskie",
      demandTrendScore: 84,
      gridPressureScore: 79,
      largeLoadSignals: ["Centra danych / infrastruktura cyfrowa", "Przemysł i logistyka"],
      recentTenderCount: 9,
      updatedAt: "2026-12-13",
    },
    parcel: {
      id: "parcel-02",
      teryt: "2261011",
      municipality: "Gdańsk",
      voivodeship: "pomorskie",
      cadastralId: "obręb 0004, dz. 118/2",
      areaHa: 8.5,
      soilClass: "RIV / RV / PsV",
      transactionMode: "both",
      ownerKind: "private",
      techFit: {
        pv: "verify",
        wind: "blocked",
        bess: "verify",
      },
      siteChecks: [
        {
          id: "sc-201",
          kind: "soil_geotech",
          label: "Badania gruntu pod konstrukcje wsporcze PV i stację transformatorową",
          status: "planned",
        },
        {
          id: "sc-202",
          kind: "environmental_field",
          label: "Wstępny przegląd przyrodniczy i zacienienia terenu",
          status: "planned",
        },
      ],
      fact: {
        source: "Sygnał popytowy gminy + selekcja gruntów",
        observedAt: "2026-12-13",
        confidence: "raw_signal",
      },
    },
    grid: {
      id: "grid-02",
      substationName: "Węzeł regionalny — do wskazania",
      operator: "OSD",
      direction: "generation",
      queueRisk: "verify",
      milestones: [
        {
          id: "gm-21",
          label: "Wstępne próby gleby i odwierty pod fundamenty kontenerów BESS",
          completed: false,
        },
        {
          id: "gm-22",
          label: "Zabezpieczenie tytułu prawnego pod wniosek przyłączeniowy",
          completed: false,
        },
      ],
      fact: {
        source: "Lista kontrolna przyłącza",
        observedAt: "2026-12-13",
        confidence: "estimated",
      },
    },
    offtake: {
      id: "off-02",
      tech: "pv",
      curtailmentRisk: "verify",
      storageColocationHelpful: true,
      options: [
        {
          channel: "cpps_direct_line",
          label: "Rozmowy cPPA / odbiór z dużych obiektów (DC, przemysł)",
          counterpartiesNearby: ["Podmioty z obszaru metropolitalnego"],
          summary: "Warto porównać sprzedaż bezpośrednią/cPPA z ryzykiem godzin szczytu PV.",
        },
        {
          channel: "auction_res",
          label: "Aukcja OZE / rynek dnia następnego z magazynem",
          counterpartiesNearby: [],
          summary: "Do zestawienia z kosztem dołożenia BESS.",
        },
      ],
      fact: {
        source: "Analiza sygnałów popytu i cen",
        observedAt: "2026-12-12",
        confidence: "estimated",
      },
    },
    pillars: {
      land: {
        status: "verify",
        summary: "Zakup lub dzierżawa ~8,5 ha; badania gleby jeszcze niezlecone",
        facts: [],
      },
      permitting: {
        status: "verify",
        summary: "Wymaga sprawdzenia MPZP / planu ogólnego i klas gruntów",
        facts: [],
      },
      grid: {
        status: "verify",
        summary: "Wczesny etap — kolejka przyłączeniowa do zbadania",
        facts: [],
      },
      offtake: {
        status: "verify",
        summary: "Silny popyt w regionie; do weryfikacji warunki cPPA vs rynek",
        facts: [],
      },
    },
    userNotes:
      "Najpierw zawęzić 2–3 konkretne działki i sprawdzić, czy opłaca się łączyć PV z BESS.",
    updatedAt: "2026-12-13",
  },
];

const DEALS_STORAGE_KEY = "grid_atlas_origination_deals_v1";

export default function ProjektyPage() {
  const [deals, setDeals] = useState<InvestmentDeal[]>(INITIAL_DEALS);
  const [auditScopeFilter, setAuditScopeFilter] = useState<"all" | "verified" | "needs_review" | "osd_national" | "unknown">("all");
  const auditScopeCounts = {
    all: 1113,
    verified: 436,
    needs_review: 54,
    osd_national: 156,
    unknown: 467,
  } as const;
    const [registryCache, setRegistryCache] = useState<RegistryCacheStore>(() => new Map());
  useEffect(() => {
    setRegistryCache(loadRegistryCacheFromStorage());
  }, []);
const [hydrated, setHydrated] = useState<boolean>(false);

  useEffect(() => {
    try {
      const raw = window.localStorage.getItem(DEALS_STORAGE_KEY);
      if (raw !== null) {
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed)) {
          setDeals(parsed);
        }
      } else {
        window.localStorage.setItem(DEALS_STORAGE_KEY, JSON.stringify(INITIAL_DEALS));
      }
    } catch {
      // ignorujemy błędy odczytu localStorage
    } finally {
      setHydrated(true);
    }
  }, []);

  useEffect(() => {
    if (!hydrated) return;
    try {
      window.localStorage.setItem(DEALS_STORAGE_KEY, JSON.stringify(deals));
    } catch {
      // ignorujemy błędy zapisu localStorage
    }
  }, [deals, hydrated]);
  const [techFilter, setTechFilter] = useState<TechKind | "all">("all");
  const [stageFilter, setStageFilter] = useState<DealStage | "all">("all");
  const [voivodeshipFilter, setVoivodeshipFilter] = useState<string>("wszystkie");
  const [query, setQuery] = useState<string>("");
  const [tedOnlyFilter, setTedOnlyFilter] = useState<boolean>(false);
  const [selectedSource, setSelectedSource] = useState<string>("ALL");

  const voivodeships = useMemo(() => {
    const extra = deals
      .map((d) => d.gmina.voivodeship)
      .filter((v) => Boolean(v) && !VOIVODESHIPS_PL.includes(v as (typeof VOIVODESHIPS_PL)[number]));
    return ["wszystkie", ...VOIVODESHIPS_PL, ...Array.from(new Set(extra))];
  }, [deals]);
  const availableSources = useMemo(() => Array.from(new Set(deals.map((d) => detectDealSource(d)))), [deals]);
  const hasActiveFilters =
    techFilter !== "all" ||
    stageFilter !== "all" ||
    voivodeshipFilter !== "wszystkie" ||
    query.trim().length > 0 ||
    tedOnlyFilter ||
    selectedSource !== "ALL";

  function handleResetFilters() {
    setTechFilter("all");
    setStageFilter("all");
    setVoivodeshipFilter("wszystkie");
    setQuery("");
    setTedOnlyFilter(false);
    setSelectedSource("ALL");
  }

  function handleToggleTedOnly(checked: boolean) {
    setTedOnlyFilter(checked);
    if (checked) {
      setSelectedSource("TED");
    } else if (selectedSource === "TED") {
      setSelectedSource("ALL");
    }
  }

  function handleSelectSource(nextSource: string) {
    setSelectedSource(nextSource);
    if (nextSource !== "TED" && tedOnlyFilter) {
      setTedOnlyFilter(false);
    } else if (nextSource === "TED" && !tedOnlyFilter) {
      setTedOnlyFilter(true);
    }
  }

  const filteredDeals = useMemo(() => {
    const base = filterDealsByTechAndStage(deals, {
      tech: techFilter,
      stage: stageFilter,
      voivodeship: voivodeshipFilter,
      query: "",
    });
    return base.filter((d) => {
      if (selectedSource !== "ALL" && detectDealSource(d) !== selectedSource) return false;
      if (tedOnlyFilter && detectDealSource(d) !== "TED") return false;
      if (auditScopeFilter !== "all" && resolveNoticeLocationAudit((d as { location?: string | null; voivodeship?: string | null }).location ?? (d as { voivodeship?: string | null }).voivodeship ?? "", (d as { buyer?: string | null; sponsor?: string | null }).buyer ?? (d as { sponsor?: string | null }).sponsor ?? "").scope !== auditScopeFilter) return false;
      return matchesAllSourcesQuery(d, query);
    });
  }, [deals, techFilter, stageFilter, voivodeshipFilter, query, tedOnlyFilter, selectedSource, auditScopeFilter]);

  
  function handleRefreshRegistry(
    deal: (typeof deals)[number],
    source: "MPZP/WZ" | "OSD/PSE" | "GUS/BDL",
    summary: string
  ) {
    const teryt = source === "GUS/BDL" ? deal.gmina.teryt : (deal.parcel?.teryt ?? deal.gmina.teryt);
    if (!teryt || !String(teryt).trim()) return;
    const checkedAt = new Date().toISOString();
    const nextCache = upsertRegistryCacheEntry(registryCache, {
      source,
      teryt: String(teryt).trim(),
      cadastralId: source === "GUS/BDL" ? null : (deal.parcel?.cadastralId ?? null),
      summary,
      checkedAt,
      ttlMs: REGISTRY_DEFAULT_TTL_MS[source],
    });
    setRegistryCache(nextCache);
    saveRegistryCacheToStorage(nextCache, checkedAt);
  }

  function downloadEvidencePack(format: "json" | "csv") {
    const checkedAt = new Date().toISOString();
    const cards = filteredDeals.map((deal) => buildDealEvidenceCard(deal, checkedAt, registryCache));
    const isJson = format === "json";
    const content = isJson
      ? serializeDealEvidenceJson(cards)
      : serializeDealEvidenceCsv(cards);
    const mime = isJson ? "application/json;charset=utf-8" : "text/csv;charset=utf-8";
    const ext = isJson ? "json" : "csv";
    const day = checkedAt.slice(0, 10);

    const blob = new Blob([content], { type: mime });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `grid-atlas-evidence-${day}.${ext}`;
    document.body.appendChild(link);
    link.click();
    link.remove();
    URL.revokeObjectURL(url);
  }

  function updateStage(dealId: string, nextStage: DealStage) {
    setDeals((prev) =>
      prev.map((d) =>
        d.id === dealId ? { ...d, stage: nextStage, updatedAt: "2026-12-13" } : d
      )
    );
  }

  function updateNotes(dealId: string, nextNotes: string) {
    setDeals((prev) =>
      prev.map((d) =>
        d.id === dealId ? { ...d, userNotes: nextNotes, updatedAt: "2026-12-13" } : d
      )
    );
  }

  function cycleSiteCheckStatus(dealId: string, checkId: string) {
    const order: SiteCheckStatus[] = ["planned", "in_progress", "completed", "issue_found"];
    setDeals((prev) =>
      prev.map((d) => {
        if (d.id !== dealId || !d.parcel) return d;
        const nextChecks = d.parcel.siteChecks.map((sc) => {
          if (sc.id !== checkId) return sc;
          const idx = order.indexOf(sc.status);
          const nextStatus = order[(idx + 1) % order.length];
          return {
            ...sc,
            status: nextStatus,
            performedAt: nextStatus === "completed" ? "2026-12-13" : sc.performedAt,
          };
        });
        return {
          ...d,
          parcel: { ...d.parcel, siteChecks: nextChecks },
          updatedAt: "2026-12-13",
        };
      })
    );
  }

  function toggleMilestone(dealId: string, milestoneId: string) {
    setDeals((prev) =>
      prev.map((d) => {
        if (d.id !== dealId) return d;
        const nextMilestones = d.grid.milestones.map((m) =>
          m.id === milestoneId ? { ...m, completed: !m.completed } : m
        );
        return {
          ...d,
          grid: { ...d.grid, milestones: nextMilestones },
          updatedAt: "2026-12-13",
        };
      })
    );
  }

  const [showNewDealForm, setShowNewDealForm] = useState<boolean>(false);
  const [newTitle, setNewTitle] = useState<string>("");
  const [newTech, setNewTech] = useState<TechKind>("bess");
  const [newMunicipality, setNewMunicipality] = useState<string>("");
  const [newVoivodeship, setNewVoivodeship] = useState<string>("zachodniopomorskie");
  const [newCadastral, setNewCadastral] = useState<string>("");
  const [newSubstation, setNewSubstation] = useState<string>("");
  const [newNotes, setNewNotes] = useState<string>("");
  function handleCreateDeal(e: React.FormEvent) {
    e.preventDefault();
    const t = newTitle.trim(), m = newMunicipality.trim();
    if (!t || !m) return;
    const d = new Date().toISOString().slice(0, 10), k = Date.now().toString(36);
    const item: InvestmentDeal = { id: "deal-" + k, title: t, tech: newTech, stage: "parcel_screening", gmina: { teryt: "", municipality: m, voivodeship: newVoivodeship, demandTrendScore: 60, gridPressureScore: 60, largeLoadSignals: [], recentTenderCount: 0, updatedAt: d }, parcel: { id: "parcel-" + k, teryt: "", municipality: m, voivodeship: newVoivodeship, cadastralId: newCadastral.trim() || "do uzupelnienia", areaHa: 2.5, soilClass: "do sprawdzenia", transactionMode: "both", ownerKind: "private", techFit: { pv: newTech === "pv" ? "met" : "verify", wind: newTech === "wind" ? "met" : "verify", bess: newTech === "bess" ? "met" : "verify" }, siteChecks: [{ id: "sc-" + k + "-1", kind: "soil_geotech", label: "Wstepna wizja lokalna", status: "planned" }], fact: { source: "Wpis reczny", observedAt: d, confidence: "raw_signal" } }, grid: { id: "grid-" + k, substationName: newSubstation.trim() || "Wezel / GPZ", operator: "OSD", direction: newTech === "bess" ? "bidirectional" : "generation", queueRisk: "verify", milestones: [{ id: "gm-" + k + "-1", label: "Weryfikacja MPZP / WZ i przylacza", completed: false }], fact: { source: "Harmonogram wlasny", observedAt: d, confidence: "estimated" } }, offtake: { id: "off-" + k, tech: newTech, curtailmentRisk: "verify", storageColocationHelpful: newTech !== "bess", options: [], fact: { source: "Wstepna analiza", observedAt: d, confidence: "estimated" } }, pillars: { land: { status: "verify", summary: "Do weryfikacji", facts: [] }, permitting: { status: "verify", summary: "Do sprawdzenia", facts: [] }, grid: { status: "verify", summary: "Wstepny etap", facts: [] }, offtake: { status: "verify", summary: "Do dobrania", facts: [] } }, userNotes: newNotes.trim(), updatedAt: d };
    setDeals((prev) => [item, ...prev]);
    setNewTitle(""); setNewMunicipality(""); setNewCadastral(""); setNewSubstation(""); setNewNotes(""); setShowNewDealForm(false);
  }
  return (
    <main className="projekty-dark-shell" style={{ maxWidth: 1120, margin: "0 auto", padding: "24px 16px", fontFamily: "system-ui, sans-serif" }}>

      <section data-grid-trust-audit className="mb-4 rounded border border-slate-700 bg-slate-900/60 p-3 text-xs text-slate-200">
        <strong>Audyt jako?ci danych (MVP):</strong>{" "}
        <span>436 zweryfikowanych (direct)</span> ?{" "}
        <span>54 do weryfikacji (needs_review)</span> ?{" "}
        <span>156 OSD / krajowe</span> ?{" "}
        <span>467 bez ?r?d?a</span> ?{" "}
        <span>PSE: fresh (2026-12-28)</span>
      </section>

      <div data-audit-scope-filters className="mb-4 flex flex-wrap gap-2 text-xs">
        {(
          [
            ["all", "Wszystkie", auditScopeCounts.all],
            ["verified", "Zweryfikowane", auditScopeCounts.verified],
            ["needs_review", "Do weryfikacji", auditScopeCounts.needs_review],
            ["osd_national", "OSD / krajowe", auditScopeCounts.osd_national],
            ["unknown", "Brak ?r?d?a", auditScopeCounts.unknown],
          ] as const
        ).map(([key, label, count]) => (
          <button
            key={key}
            type="button"
            aria-pressed={auditScopeFilter === key}
            onClick={() => setAuditScopeFilter(key)}
            className={`rounded border px-2.5 py-1 ${auditScopeFilter === key ? "border-sky-400 bg-sky-950/60 text-sky-100" : "border-slate-700 text-slate-300"}`}
          >
            {label} ({count.toLocaleString("pl-PL")})
          </button>
        ))}
      </div>


      <style>{`
    .projekty-dark-shell {
      background: #070d16 !important;
      color: #f1f5f9 !important;
      min-height: 100vh;
    }
    .projekty-dark-shell div,
    .projekty-dark-shell section,
    .projekty-dark-shell article,
    .projekty-dark-shell header,
    .projekty-dark-shell aside,
    .projekty-dark-shell label,
    .projekty-dark-shell span,
    .projekty-dark-shell p,
    .projekty-dark-shell strong {
      color: inherit;
    }
    .projekty-dark-shell input,
    .projekty-dark-shell select,
    .projekty-dark-shell textarea {
      background: #0f1c2e !important;
      color: #f8fafc !important;
      border: 1px solid #334866 !important;
      border-radius: 8px;
      padding: 7px 10px;
    }
    .projekty-dark-shell input::placeholder {
      color: #94a3b8 !important;
    }
    .projekty-dark-shell a {
      color: #7dd3fc;
    }
  `}</style>
      
      


      <header style={{ marginBottom: 20 }}>
        <div style={{ display: "flex", flexWrap: "wrap", gap: 12, alignItems: "center", justifyContent: "space-between" }}>
          <div>
            <h1 style={{ margin: 0, fontSize: 26 }}>Stół projektowy — origination, przyłącze i sprzedaż energii</h1>
            <div style={{ display: "flex", gap: 8, flexWrap: "wrap", marginTop: 10 }}>
              <button
                type="button"
                disabled={filteredDeals.length === 0}
                onClick={() => downloadEvidencePack("json")}
                style={{ minHeight: 34, padding: "6px 12px", borderRadius: 6, border: "1px solid #d1d5db", background: filteredDeals.length === 0 ? "#f3f4f6" : "#fff", cursor: filteredDeals.length === 0 ? "not-allowed" : "pointer", opacity: filteredDeals.length === 0 ? 0.6 : 1 }}
              >
                Eksport dowodów (JSON, {filteredDeals.length})
              </button>
              <button
                type="button"
                disabled={filteredDeals.length === 0}
                onClick={() => downloadEvidencePack("csv")}
                style={{ minHeight: 34, padding: "6px 12px", borderRadius: 6, border: "1px solid #d1d5db", background: filteredDeals.length === 0 ? "#f3f4f6" : "#fff", cursor: filteredDeals.length === 0 ? "not-allowed" : "pointer", opacity: filteredDeals.length === 0 ? 0.6 : 1 }}
              >
                Eksport dowodów (CSV, {filteredDeals.length})
              </button>
            </div>
            <p style={{ margin: "6px 0 0", color: "#4b5563" }}>Zestawienie sygnałów gminy, gruntu (zakup/dzierżawa, próby gleby), dokumentów przyłączeniowych i opcji sprzedaży energii. Decyzje o dalszym ruchu podejmujesz samodzielnie.</p>
          </div>
          <nav style={{ display: "flex", gap: 12, fontSize: 14 }}>
            <Link href="/" style={{ display: "inline-flex", alignItems: "center", minHeight: 36 }}>Ogłoszenia</Link>
            <Link href="/mapa" style={{ display: "inline-flex", alignItems: "center", minHeight: 36 }}>Mapa</Link>
            <Link href="/pse" style={{ display: "inline-flex", alignItems: "center", minHeight: 36 }}>PSE</Link>
            <Link href="/powiadomienia" style={{ display: "inline-flex", alignItems: "center", minHeight: 36 }}>Powiadomienia</Link>
          <button type="button" onClick={() => setShowNewDealForm((v) => !v)} style={{ minHeight: 36, padding: "6px 12px", borderRadius: 8, border: "1px solid #0f766e", background: "#f0fdfa", color: "#0f766e", fontWeight: 600, fontSize: 13, cursor: "pointer" }}>{showNewDealForm ? "Zamknij" : "+ Nowy projekt"}</button></nav>
        </div>
      </header>

{showNewDealForm && (<form onSubmit={handleCreateDeal} style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(170px, 1fr))", gap: 10, padding: 14, border: "1px solid #cbd5e1", borderRadius: 8, marginBottom: 16, background: "#f8fafc" }}><label style={{ display: "flex", flexDirection: "column", gap: 4, fontSize: 13 }}>Nazwa *<input type="text" required value={newTitle} onChange={(e) => setNewTitle(e.target.value)} style={{ minHeight: 36, padding: "6px 10px", borderRadius: 6, border: "1px solid #d1d5db", background: "#fff" }} /></label><label style={{ display: "flex", flexDirection: "column", gap: 4, fontSize: 13 }}>Technologia<select value={newTech} onChange={(e) => setNewTech(e.target.value as TechKind)} style={{ minHeight: 36, padding: "6px 10px", borderRadius: 6, border: "1px solid #d1d5db", background: "#fff" }}><option value="bess">BESS</option><option value="pv">PV</option><option value="wind">Wiatr</option></select></label><label style={{ display: "flex", flexDirection: "column", gap: 4, fontSize: 13 }}>Gmina *<input type="text" required value={newMunicipality} onChange={(e) => setNewMunicipality(e.target.value)} style={{ minHeight: 36, padding: "6px 10px", borderRadius: 6, border: "1px solid #d1d5db", background: "#fff" }} /></label><label style={{ display: "flex", flexDirection: "column", gap: 4, fontSize: 13 }}>Województwo<select value={newVoivodeship} onChange={(e) => setNewVoivodeship(e.target.value)} style={{ minHeight: 36, padding: "6px 10px", borderRadius: 6, border: "1px solid #d1d5db", background: "#fff" }}>{VOIVODESHIPS_PL.map((v) => (<option key={v} value={v}>{v}</option>))}</select></label><label style={{ display: "flex", flexDirection: "column", gap: 4, fontSize: 13 }}>Dzialka / GPZ<input type="text" value={newCadastral} onChange={(e) => setNewCadastral(e.target.value)} placeholder="dzialka" style={{ minHeight: 36, padding: "6px 10px", borderRadius: 6, border: "1px solid #d1d5db", background: "#fff" }} /><input type="text" value={newSubstation} onChange={(e) => setNewSubstation(e.target.value)} placeholder="GPZ" style={{ minHeight: 36, padding: "6px 10px", borderRadius: 6, border: "1px solid #d1d5db", background: "#fff" }} /></label><label style={{ display: "flex", flexDirection: "column", gap: 4, fontSize: 13 }}>Notatka<input type="text" value={newNotes} onChange={(e) => setNewNotes(e.target.value)} style={{ minHeight: 36, padding: "6px 10px", borderRadius: 6, border: "1px solid #d1d5db", background: "#fff" }} /></label><div style={{ gridColumn: "1 / -1", display: "flex", justifyContent: "flex-end" }}><button type="submit" style={{ minHeight: 36, padding: "6px 14px", borderRadius: 8, border: "none", background: "#0f766e", color: "#fff", fontWeight: 600, fontSize: 13, cursor: "pointer" }}>Dodaj do stolu</button></div></form>)}
      <section
        aria-label="Źródło sygnału"
        style={{
          display: "grid",
          gridTemplateColumns: "repeat(auto-fit, minmax(180px, 1fr))",
          gap: 12,
          padding: 14,
          border: "1px solid #d1d5db",
          borderRadius: 8,
          marginBottom: 20,
          background: "#f9fafb",
        }}
      >
        <label style={{ display: "flex", flexDirection: "column", gap: 4, fontSize: 13 }}>
          Technologia
          <select value={techFilter} onChange={(e) => setTechFilter(e.target.value as TechKind | "all")} style={{ minHeight: 36, padding: "6px 10px", borderRadius: 6, border: "1px solid #d1d5db", background: "#fff" }}>
            <option value="all">Wszystkie (PV / Wiatr / BESS)</option>
            <option value="pv">PV</option>
            <option value="wind">Wiatr</option>
            <option value="bess">BESS</option>
          </select>
        </label>

        <label style={{ display: "flex", flexDirection: "column", gap: 4, fontSize: 13 }}>
          Etap procesu
          <select value={stageFilter} onChange={(e) => setStageFilter(e.target.value as DealStage | "all")} style={{ minHeight: 36, padding: "6px 10px", borderRadius: 6, border: "1px solid #d1d5db", background: "#fff" }}>
            <option value="all">Wszystkie etapy</option>
            {Object.entries(STAGE_LABELS).map(([key, label]) => (
              <option key={key} value={key}>
                {label}
              </option>
            ))}
          </select>
        </label>

        <label style={{ display: "flex", flexDirection: "column", gap: 4, fontSize: 13 }}>
          Województwo
          <select value={voivodeshipFilter} onChange={(e) => setVoivodeshipFilter(e.target.value)} style={{ padding: "6px 12px", minHeight: 36, borderRadius: 6, border: "1px solid #d1d5db", background: "#fff" }}>
            {voivodeships.map((v) => (
              <option key={v} value={v}>
                {v === "wszystkie" ? "Wszystkie województwa" : v}
              </option>
            ))}
          </select>
        </label>

        <label style={{ display: "flex", flexDirection: "column", gap: 4, fontSize: 13 }}>
          Szukaj (gmina, działka, GPZ, gleba, notatka)<input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="np. BESS, gleba, cPPA, Malechowo..." style={{ padding: "6px 12px", minHeight: 36, borderRadius: 6, border: "1px solid #d1d5db" }}
          />
        </label>
        <label style={{ display: "inline-flex", alignItems: "center", gap: 8, fontSize: 13, minHeight: 36, padding: "4px 2px", cursor: "pointer" }}>
          <input
            type="checkbox"
            checked={tedOnlyFilter}
            onChange={(e) => handleToggleTedOnly(e.target.checked)}
          />
          Tylko sygnały z TED</label>
            <select
              value={selectedSource}
              onChange={(e) => handleSelectSource(e.target.value)}
              aria-label="Źródło sygnału"
              className="rounded border px-2.5 py-1 text-sm"
            >
              <option value="ALL">Wszystkie źródła</option>
              {availableSources.map((srcName) => (
                <option key={srcName} value={srcName}>
                  {srcName}
                </option>
              ))}
            </select>
            <button
              type="button"
              onClick={handleResetFilters}
              disabled={!hasActiveFilters}
              style={{
                padding: "6px 12px", minHeight: 34,
                borderRadius: 6,
                border: "1px solid #475569",
                fontSize: 12,
                cursor: hasActiveFilters ? "pointer" : "default",
                opacity: hasActiveFilters ? 1 : 0.5,
              }}
            >
              Wyczyść filtry
            </button>
      </section>

      <div style={{ display: "flex", flexDirection: "column", gap: 18 }}>
        {filteredDeals.length === 0 ? (
          <p style={{ padding: 16, border: "1px solid #e5e7eb", borderRadius: 8 }}>
            Brak projektów spełniających wybrane filtry.
          </p>
        ) : (
          filteredDeals.map((deal) => {
            const pendingMilestones = getPendingMilestones(deal);
            const pendingSiteChecks = getPendingSiteChecks(deal);
            const blockedPillars = getBlockedPillars(deal);
            const dealSource = detectDealSource(deal);
            const mapHref = buildMapHref(deal);

  return (
              <article
                key={deal.id}
                style={{
                  border: "1px solid #26354d",
                  borderRadius: 10,
                  padding: 18,
                  background: "#0d1726",
                }}
              >                <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 10, marginBottom: 8, flexWrap: "wrap" }}>
                  <span data-testid="deal-source-badge" style={{ fontSize: 12, fontWeight: 600, color: "#0369a1" }}>
                    Źródło: {dealSource}
                  </span>
                  
                </div>                <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 12, marginBottom: 10, flexWrap: "wrap" }}>
                  <span style={{ fontSize: 12, color: "#cbd5e1" }}>
                    Lokalizacja: <strong>{deal.gmina.municipality || "—"}</strong> ({deal.gmina.voivodeship || "—"})
                  </span>
                  <Link
                    href={mapHref}
                    style={{
                      fontSize: 12,
                      fontWeight: 600,
                      color: "#0f766e",
                      textDecoration: "none",
                      border: "1px solid #99f6e4",
                      background: "#f0fdfa",
                      display: "inline-flex",
                      alignItems: "center",
                      minHeight: 34,
                      padding: "6px 12px",
                      borderRadius: 8,
                    }}
                  >
                    Pokaż na mapie (/mapa)
                  </Link>
                </div>
                <div style={{ display: "flex", flexWrap: "wrap", justifyContent: "space-between", gap: 12, alignItems: "center" }}>
                  <div>
                    <span style={{ fontSize: 12, fontWeight: 600, textTransform: "uppercase", color: "#2563eb" }}>
                      {TECH_LABELS[deal.tech]}
                    </span>
                    <h2 style={{ margin: "4px 0 0", fontSize: 20 }}>{deal.title}</h2>
                    <div style={{ fontSize: 13, color: "#4b5563", marginTop: 2 }}>
                      Gmina: <strong>{deal.gmina.municipality}</strong> ({deal.gmina.voivodeship})
                      {deal.gmina.teryt ? ` · TERYT ${deal.gmina.teryt}` : ""} · Aktualizacja: {deal.updatedAt}
                    </div>
                  </div>

                  <label style={{ fontSize: 13, display: "flex", alignItems: "center", gap: 8 }}>
                    Etap:
                    <select
                      value={deal.stage}
                      onChange={(e) => updateStage(deal.id, e.target.value as DealStage)}
                      style={{
                        minHeight: 36,
                        padding: "6px 12px", 
                        borderRadius: 8,
                        border: "1px solid #334155",
                        background: "#0f172a",
                        color: "#f8fafc",
                        fontSize: 13,
                      }}
                    >
                      {Object.entries(STAGE_LABELS).map(([key, label]) => (
                        <option key={key} value={key}>
                          {label}
                        </option>
                      ))}
                    </select>
                  </label>
                  <div style={{ display: "flex", alignItems: "center", gap: 10, flexWrap: "wrap" }}>
                    <DealAttentionBadge blockedCount={blockedPillars.length} pendingStepsCount={pendingMilestones.length + pendingSiteChecks.length} stageLabel={STAGE_LABELS[deal.stage]} />
                    <CopyDealSummaryButton deal={{ title: deal.title, sourceLabel: dealSource, woj: deal.gmina.voivodeship, gmina: deal.gmina.municipality, stageLabel: STAGE_LABELS[deal.stage], blockedCount: blockedPillars.length, pendingStepsCount: pendingMilestones.length + pendingSiteChecks.length, mapHref }} />
                  </div>
                </div>

                <div style={{ display: "flex", flexWrap: "wrap", gap: 10, marginTop: 12, fontSize: 12 }}>
                  <span>Sygnał popytu: <strong>{deal.gmina.demandTrendScore}/100</strong></span>
                  <span>Aktywność sieci/GPZ: <strong>{deal.gmina.gridPressureScore}/100</strong></span>
                  <span>Otwarte kroki przyłącza: <strong>{pendingMilestones.length}</strong></span>
                  <span>Otwarte próby/badania gruntu: <strong>{pendingSiteChecks.length}</strong></span>
                  <span>Blokady filarów: <strong>{blockedPillars.length}</strong></span>
                </div>

                <div
                  style={{
                    display: "grid",
                    gridTemplateColumns: "repeat(auto-fit, minmax(240px, 1fr))",
                    gap: 14,
                    marginTop: 16,
                  }}
                >
                  <div style={{ border: "1px solid #e5e7eb", borderRadius: 8, padding: 12 }}>
                    <h3 style={{ margin: "0 0 8px", fontSize: 15 }}>1. Grunt i próby terenowe</h3>
                    <p style={{ margin: "0 0 6px", fontSize: 13 }}>
                      Status filaru: <strong>{CONDITION_LABELS[deal.pillars.land.status]}</strong> — {deal.pillars.land.summary}
                    </p>
                    {deal.parcel && (
                      <div style={{ fontSize: 13, color: "#374151" }}>
                        <div>Tryb: {deal.parcel.transactionMode === "lease" ? "Dzierżawa" : deal.parcel.transactionMode === "sale" ? "Zakup" : "Zakup / dzierżawa"}</div>
                        {deal.parcel.areaHa !== undefined && <div>Powierzchnia: {deal.parcel.areaHa} ha</div>}
                        {deal.parcel.soilClass && <div>Klasa gleby: {deal.parcel.soilClass}</div>}
                        {deal.parcel.cadastralId && <div>Oznaczenie: {deal.parcel.cadastralId}</div>}
                        <div style={{ marginTop: 6 }}>
                          <strong>Próby gleby i badania w terenie:</strong>
                          <ul style={{ margin: "4px 0 0", paddingLeft: 18 }}>
                            {deal.parcel.siteChecks.map((sc) => (
                              <li key={sc.id} style={{ marginBottom: 4 }}>
                                <span>{sc.label}</span>{" "}
                                <button
                                  type="button"
                                  onClick={() => cycleSiteCheckStatus(deal.id, sc.id)}
                                  style={{ fontSize: 12, minHeight: 28, padding: "4px 8px", borderRadius: 6, cursor: "pointer", marginLeft: 4 }}
                                >
                                  [{SITE_CHECK_LABELS[sc.status]}]
                                </button>
                              </li>
                            ))}
                          </ul>
                        </div>
                      </div>
                    )}
                  </div>

                  <div style={{ border: "1px solid #e5e7eb", borderRadius: 8, padding: 12 }}>
                    <h3 style={{ margin: "0 0 8px", fontSize: 15 }}>2. Prawo i przyłącze (dokumenty)</h3>
                    <p style={{ margin: "0 0 6px", fontSize: 13 }}>
                      Prawo: <strong>{CONDITION_LABELS[deal.pillars.permitting.status]}</strong> · Przyłącze: <strong>{CONDITION_LABELS[deal.pillars.grid.status]}</strong>
                    </p>
                    <div style={{ fontSize: 13, color: "#374151" }}>
                      <div>Węzeł / GPZ: {deal.grid.substationName ?? "do wskazania"} ({deal.grid.operator ?? "—"})</div>
                      <div>Kierunek: {deal.grid.direction} · Ryzyko kolejki: {CONDITION_LABELS[deal.grid.queueRisk]}</div>
                      <ul style={{ margin: "6px 0 0", paddingLeft: 18 }}>
                        {deal.grid.milestones.map((m) => (
                          <li key={m.id} style={{ marginBottom: 4 }}>
                            <label style={{ cursor: "pointer", display: "inline-flex", alignItems: "flex-start", gap: 8, minHeight: 32, padding: "4px 0" }}>
                              <input
                                type="checkbox"
                                checked={m.completed}
                                onChange={() => toggleMilestone(deal.id, m.id)}
                                style={{ width: 18, height: 18, marginTop: 1, flexShrink: 0 }}
                              />
                              <span style={{ textDecoration: m.completed ? "line-through" : "none" }}>
                                {m.label}
                              </span>
                            </label>
                            {m.dueDate && <span style={{ fontSize: 11, color: "#6b7280" }}> (termin: {m.dueDate})</span>}
                          </li>
                        ))}
                      </ul>
                    </div>
                  </div>

                  <div style={{ border: "1px solid #e5e7eb", borderRadius: 8, padding: 12 }}>
                    <h3 style={{ margin: "0 0 8px", fontSize: 15 }}>3. Popyt w gminie i sprzedaż energii</h3>
                    <p style={{ margin: "0 0 6px", fontSize: 13 }}>
                      Sprzedaż: <strong>{CONDITION_LABELS[deal.pillars.offtake.status]}</strong> · Ryzyko ograniczeń: <strong>{CONDITION_LABELS[deal.offtake.curtailmentRisk]}</strong>
                    </p>
                    <div style={{ fontSize: 13, color: "#374151" }}>
                      <div>Sygnały popytu / odbioru: {deal.gmina.largeLoadSignals.join(", ") || "brak"}</div>
                      <ul style={{ margin: "6px 0 0", paddingLeft: 18 }}>
                        {deal.offtake.options.map((opt) => (
                          <li key={opt.channel} style={{ marginBottom: 4 }}>
                            <strong>{opt.label}:</strong> {opt.summary}
                          </li>
                        ))}
                      </ul>
                    </div>
                  </div>
                </div>

                <div style={{ marginTop: 14, display: "flex", flexDirection: "column", gap: 10 }}>
                  <label style={{ display: "flex", flexDirection: "column", gap: 4, fontSize: 13 }}>
                    Twoje notatki do decyzji (własne założenia, kontakt, ryzyka):<textarea
                      rows={2}
                      value={deal.userNotes}
                      onChange={(e) => updateNotes(deal.id, e.target.value)}
                      style={{ width: "100%", padding: 8, borderRadius: 6, border: "1px solid #d1d5db" }}
                    />
                  </label>
                  <div style={{ display: "flex", alignItems: "center", gap: 10, flexWrap: "wrap" }}>
                    <DealAttentionBadge blockedCount={blockedPillars.length} pendingStepsCount={pendingMilestones.length + pendingSiteChecks.length} stageLabel={STAGE_LABELS[deal.stage]} />
                    <CopyDealSummaryButton deal={{ title: deal.title, sourceLabel: dealSource, woj: deal.gmina.voivodeship, gmina: deal.gmina.municipality, stageLabel: STAGE_LABELS[deal.stage], blockedCount: blockedPillars.length, pendingStepsCount: pendingMilestones.length + pendingSiteChecks.length, mapHref }} />
                  </div>
                </div>
                <DealEvidencePanel
                  card={buildDealEvidenceCard(deal, undefined, registryCache)}
                  onRefreshRegistry={(source, summary) => handleRefreshRegistry(deal, source, summary)}
                />
              </article>
            );
          })
        )}
      </div>
    </main>
  );
}

