"use client";

import { buildMapHref, detectDealSource, matchesAllSourcesQuery } from "../../lib/projekty-sources";
import { CopyDealSummaryButton } from "../../components/CopyDealSummaryButton";
import { DealAttentionBadge, LocationConfidenceBadge } from "../../components/DealStatusBadges";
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

const STAGE_LABELS: Record<DealStage, string> = {
  signal_watch: "Obserwacja sygna\u0142u",
  parcel_screening: "Selekcja dzia\u0142ki",
  land_negotiation: "Rozmowy o gruncie",
  grid_filing: "Dokumenty i przy\u0142\u0105cze",
  offtake_structuring: "Sprzeda\u017C energii / offtake",
  on_hold: "Wstrzymany",
  passed: "Od\u0142o\u017Cony / rezygnacja",
};

const TECH_LABELS: Record<TechKind, string> = {
  pv: "PV",
  wind: "Wiatr",
  bess: "BESS",
};

const CONDITION_LABELS: Record<ConditionStatus, string> = {
  met: "Spe\u0142niony",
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
    title: "BESS 60 MW \u2014 w\u0119ze\u0142 p\u00F3\u0142nocny i strefa przemys\u0142owa",
    tech: "bess",
    stage: "grid_filing",
    gmina: {
      teryt: "3213042",
      municipality: "Malechowo",
      voivodeship: "zachodniopomorskie",
      demandTrendScore: 76,
      gridPressureScore: 71,
      largeLoadSignals: ["Rozbudowa linii / GPZ", "Odbi\u00F3r przemys\u0142owy w regionie"],
      recentTenderCount: 5,
      updatedAt: "2026-12-13",
    },
    parcel: {
      id: "parcel-01",
      teryt: "3213042",
      municipality: "Malechowo",
      voivodeship: "zachodniopomorskie",
      cadastralId: "obr\u0119b 0004, dz. 118/2",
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
          label: "Wst\u0119pne pr\u00F3by gleby i odwierty pod fundamenty kontener\u00F3w BESS",
          status: "in_progress",
          note: "Zlecone 4 sondowania wst\u0119pne",
        },
        {
          id: "sc-102",
          kind: "water_table",
          label: "Pomiar poziomu w\u00F3d gruntowych i ch\u0142onno\u015Bci gruntu",
          status: "planned",
        },
        {
          id: "sc-103",
          kind: "access_grid_walk",
          label: "Wizja lokalna: dojazd ci\u0119\u017Cki i trasa kablowa do GPZ",
          status: "completed",
          performedAt: "2026-12-09",
        },
      ],
      fact: {
        source: "Oferta dzier\u017Cawy gruntu (dane przyk\u0142adowe do uzupe\u0142nienia)",
        observedAt: "2026-12-11",
        confidence: "raw_signal",
        note: "Wymaga potwierdzenia w KW i MPZP/WZ.",
      },
    },
    grid: {
      id: "grid-01",
      substationName: "GPZ w rejonie p\u00F3\u0142nocnym",
      operator: "OSD",
      direction: "bidirectional",
      queueRisk: "verify",
      milestones: [
        {
          id: "gm-1",
          label: "Warunkowa umowa dzier\u017Cawy (uzale\u017Cniona od warunk\u00F3w przy\u0142\u0105czenia)",
          completed: true,
        },
        {
          id: "gm-2",
          label: "Wniosek o okre\u015Blenie warunk\u00F3w przy\u0142\u0105czenia (odbi\u00F3r + wprowadzanie)",
          dueDate: "2027-01-25",
          completed: false,
        },
        {
          id: "gm-3",
          label: "Weryfikacja MPZP / WZ i wymog\u00F3w \u015Brodowiskowych",
          completed: false,
        },
      ],
      fact: {
        source: "Harmonogram w\u0142asny inwestora",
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
          label: "Rynek mocy + arbitra\u017C dobowy / us\u0142ugi systemowe",
          counterpartiesNearby: ["Odbiorcy lokalni w powiecie"],
          summary: "Do por\u00F3wnania z kontraktami elastyczno\u015Bci i cenami godzinowymi.",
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
        summary: "Dzier\u017Cawa 2,1 ha; pr\u00F3by gleby w toku",
        facts: [],
      },
      permitting: {
        status: "verify",
        summary: "Do potwierdzenia w dokumentach planistycznych gminy",
        facts: [],
      },
      grid: {
        status: "verify",
        summary: "Przygotowanie wniosku przy\u0142\u0105czeniowego i kontrola termin\u00F3w",
        facts: [],
      },
      offtake: {
        status: "verify",
        summary: "Por\u00F3wnanie scenariuszy cenowych i elastyczno\u015Bci",
        facts: [],
      },
    },
    userNotes:
      "Sprawdzi\u0107 wynik pr\u00F3b gleby przed wp\u0142at\u0105 zaliczki na warunki przy\u0142\u0105czenia.",
    updatedAt: "2026-12-13",
  },
  {
    id: "deal-pv-02",
    title: "Farma PV + wariant cPPA przy rosn\u0105cym zapotrzebowaniu",
    tech: "pv",
    stage: "parcel_screening",
    gmina: {
      teryt: "2261011",
      municipality: "Gda\u0144sk",
      voivodeship: "pomorskie",
      demandTrendScore: 84,
      gridPressureScore: 79,
      largeLoadSignals: ["Centra danych / infrastruktura cyfrowa", "Przemys\u0142 i logistyka"],
      recentTenderCount: 9,
      updatedAt: "2026-12-13",
    },
    parcel: {
      id: "parcel-02",
      teryt: "2261011",
      municipality: "Gda\u0144sk",
      voivodeship: "pomorskie",
      cadastralId: "obr\u0119b 0004, dz. 118/2",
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
          label: "Badania gruntu pod konstrukcje wsporcze PV i stacj\u0119 transformatorow\u0105",
          status: "planned",
        },
        {
          id: "sc-202",
          kind: "environmental_field",
          label: "Wst\u0119pny przegl\u0105d przyrodniczy i zacienienia terenu",
          status: "planned",
        },
      ],
      fact: {
        source: "Sygna\u0142 popytowy gminy + selekcja grunt\u00F3w",
        observedAt: "2026-12-13",
        confidence: "raw_signal",
      },
    },
    grid: {
      id: "grid-02",
      substationName: "W\u0119ze\u0142 regionalny \u2014 do wskazania",
      operator: "OSD",
      direction: "generation",
      queueRisk: "verify",
      milestones: [
        {
          id: "gm-21",
          label: "Wst\u0119pne pr\u00F3by gleby i odwierty pod fundamenty kontener\u00F3w BESS",
          completed: false,
        },
        {
          id: "gm-22",
          label: "Zabezpieczenie tytu\u0142u prawnego pod wniosek przy\u0142\u0105czeniowy",
          completed: false,
        },
      ],
      fact: {
        source: "Lista kontrolna przy\u0142\u0105cza",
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
          label: "Rozmowy cPPA / odbi\u00F3r z du\u017Cych obiekt\u00F3w (DC, przemys\u0142)",
          counterpartiesNearby: ["Podmioty z obszaru metropolitalnego"],
          summary: "Warto por\u00F3wna\u0107 sprzeda\u017C bezpo\u015Bredni\u0105/cPPA z ryzykiem godzin szczytu PV.",
        },
        {
          channel: "auction_res",
          label: "Aukcja OZE / rynek dnia nast\u0119pnego z magazynem",
          counterpartiesNearby: [],
          summary: "Do zestawienia z kosztem do\u0142o\u017Cenia BESS.",
        },
      ],
      fact: {
        source: "Analiza sygna\u0142\u00F3w popytu i cen",
        observedAt: "2026-12-12",
        confidence: "estimated",
      },
    },
    pillars: {
      land: {
        status: "verify",
        summary: "Zakup lub dzier\u017Cawa ~8,5 ha; badania gleby jeszcze niezlecone",
        facts: [],
      },
      permitting: {
        status: "verify",
        summary: "Wymaga sprawdzenia MPZP / planu og\u00F3lnego i klas grunt\u00F3w",
        facts: [],
      },
      grid: {
        status: "verify",
        summary: "Wczesny etap \u2014 kolejka przy\u0142\u0105czeniowa do zbadania",
        facts: [],
      },
      offtake: {
        status: "verify",
        summary: "Silny popyt w regionie; do weryfikacji warunki cPPA vs rynek",
        facts: [],
      },
    },
    userNotes:
      "Najpierw zaw\u0119zi\u0107 2\u20133 konkretne dzia\u0142ki i sprawdzi\u0107, czy op\u0142aca si\u0119 \u0142\u0105czy\u0107 PV z BESS.",
    updatedAt: "2026-12-13",
  },
];

const DEALS_STORAGE_KEY = "grid_atlas_origination_deals_v1";

export default function ProjektyPage() {
  const [deals, setDeals] = useState<InvestmentDeal[]>(INITIAL_DEALS);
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
      // ignorujemy b\u0142\u0119dy odczytu localStorage
    } finally {
      setHydrated(true);
    }
  }, []);

  useEffect(() => {
    if (!hydrated) return;
    try {
      window.localStorage.setItem(DEALS_STORAGE_KEY, JSON.stringify(deals));
    } catch {
      // ignorujemy b\u0142\u0119dy zapisu localStorage
    }
  }, [deals, hydrated]);
  const [techFilter, setTechFilter] = useState<TechKind | "all">("all");
  const [stageFilter, setStageFilter] = useState<DealStage | "all">("all");
  const [voivodeshipFilter, setVoivodeshipFilter] = useState<string>("wszystkie");
  const [query, setQuery] = useState<string>("");
  const [tedOnlyFilter, setTedOnlyFilter] = useState<boolean>(false);
  const [selectedSource, setSelectedSource] = useState<string>("ALL");

  const voivodeships = useMemo(() => {
    const unique = new Set(deals.map((d) => d.gmina.voivodeship).filter(Boolean));
    return ["wszystkie", ...Array.from(unique)];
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
      return matchesAllSourcesQuery(d, query);
    });
  }, [deals, techFilter, stageFilter, voivodeshipFilter, query, tedOnlyFilter, selectedSource]);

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

  const [showNewDealForm, setShowNewDealForm] = useState(false);
  const [newTitle, setNewTitle] = useState("");
  const [newTech, setNewTech] = useState<TechKind>("bess");
  const [newMunicipality, setNewMunicipality] = useState("");
  const [newCadastral, setNewCadastral] = useState("");
  const [newSubstation, setNewSubstation] = useState("");
  const [newNotes, setNewNotes] = useState("");
  function handleCreateDeal(e: React.FormEvent) {
    e.preventDefault();
    const t = newTitle.trim(), m = newMunicipality.trim();
    if (!t || !m) return;
    const d = new Date().toISOString().slice(0, 10), k = Date.now().toString(36);
    const item: InvestmentDeal = { id: "deal-" + k, title: t, tech: newTech, stage: "parcel_screening", gmina: { teryt: "", municipality: m, voivodeship: "zachodniopomorskie", demandTrendScore: 60, gridPressureScore: 60, largeLoadSignals: [], recentTenderCount: 0, updatedAt: d }, parcel: { id: "parcel-" + k, teryt: "", municipality: m, voivodeship: "zachodniopomorskie", cadastralId: newCadastral.trim() || "do uzupelnienia", areaHa: 2.5, soilClass: "do sprawdzenia", transactionMode: "both", ownerKind: "private", techFit: { pv: newTech === "pv" ? "met" : "verify", wind: newTech === "wind" ? "met" : "verify", bess: newTech === "bess" ? "met" : "verify" }, siteChecks: [{ id: "sc-" + k + "-1", kind: "soil_geotech", label: "Wstepna wizja lokalna", status: "planned" }], fact: { source: "Wpis reczny", observedAt: d, confidence: "raw_signal" } }, grid: { id: "grid-" + k, substationName: newSubstation.trim() || "Wezel / GPZ", operator: "OSD", direction: newTech === "bess" ? "bidirectional" : "generation", queueRisk: "verify", milestones: [{ id: "gm-" + k + "-1", label: "Weryfikacja MPZP / WZ i przylacza", completed: false }], fact: { source: "Harmonogram wlasny", observedAt: d, confidence: "estimated" } }, offtake: { id: "off-" + k, tech: newTech, curtailmentRisk: "verify", storageColocationHelpful: newTech !== "bess", options: [], fact: { source: "Wstepna analiza", observedAt: d, confidence: "estimated" } }, pillars: { land: { status: "verify", summary: "Do weryfikacji", facts: [] }, permitting: { status: "verify", summary: "Do sprawdzenia", facts: [] }, grid: { status: "verify", summary: "Wstepny etap", facts: [] }, offtake: { status: "verify", summary: "Do dobrania", facts: [] } }, userNotes: newNotes.trim(), updatedAt: d };
    setDeals((prev) => [item, ...prev]);
    setNewTitle(""); setNewMunicipality(""); setNewCadastral(""); setNewSubstation(""); setNewNotes(""); setShowNewDealForm(false);
  }
  return (
    <main className="projekty-dark-shell" style={{ maxWidth: 1120, margin: "0 auto", padding: "24px 16px", fontFamily: "system-ui, sans-serif" }}>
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
            <h1 style={{ margin: 0, fontSize: 26 }}>St\u00F3\u0142 projektowy \u2014 origination, przy\u0142\u0105cze i sprzeda\u017C energii</h1>
            <p style={{ margin: "6px 0 0", color: "#4b5563" }}>Zestawienie sygna\u0142\u00F3w gminy, gruntu (zakup/dzier\u017Cawa, pr\u00F3by gleby), dokument\u00F3w przy\u0142\u0105czeniowych i opcji sprzeda\u017Cy energii. Decyzje o dalszym ruchu podejmujesz samodzielnie.</p>
          </div>
          <nav style={{ display: "flex", gap: 12, fontSize: 14 }}>
            <Link href="/" style={{ display: "inline-flex", alignItems: "center", minHeight: 36 }}>Og\u0142oszenia</Link>
            <Link href="/mapa" style={{ display: "inline-flex", alignItems: "center", minHeight: 36 }}>Mapa</Link>
            <Link href="/pse" style={{ display: "inline-flex", alignItems: "center", minHeight: 36 }}>PSE</Link>
            <Link href="/powiadomienia" style={{ display: "inline-flex", alignItems: "center", minHeight: 36 }}>Powiadomienia</Link>
          <button type="button" onClick={() => setShowNewDealForm((v) => !v)} style={{ minHeight: 36, padding: "6px 12px", borderRadius: 8, border: "1px solid #0f766e", background: "#f0fdfa", color: "#0f766e", fontWeight: 600, fontSize: 13, cursor: "pointer" }}>{showNewDealForm ? "Zamknij" : "+ Nowy projekt"}</button></nav>
        </div>
      </header>

{showNewDealForm && (<form onSubmit={handleCreateDeal} style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(170px, 1fr))", gap: 10, padding: 14, border: "1px solid #cbd5e1", borderRadius: 8, marginBottom: 16, background: "#f8fafc" }}><label style={{ display: "flex", flexDirection: "column", gap: 4, fontSize: 13 }}>Nazwa *<input type="text" required value={newTitle} onChange={(e) => setNewTitle(e.target.value)} style={{ minHeight: 36, padding: "6px 10px", borderRadius: 6, border: "1px solid #d1d5db", background: "#fff" }} /></label><label style={{ display: "flex", flexDirection: "column", gap: 4, fontSize: 13 }}>Technologia<select value={newTech} onChange={(e) => setNewTech(e.target.value as TechKind)} style={{ minHeight: 36, padding: "6px 10px", borderRadius: 6, border: "1px solid #d1d5db", background: "#fff" }}><option value="bess">BESS</option><option value="pv">PV</option><option value="wind">Wiatr</option></select></label><label style={{ display: "flex", flexDirection: "column", gap: 4, fontSize: 13 }}>Gmina *<input type="text" required value={newMunicipality} onChange={(e) => setNewMunicipality(e.target.value)} style={{ minHeight: 36, padding: "6px 10px", borderRadius: 6, border: "1px solid #d1d5db", background: "#fff" }} /></label><label style={{ display: "flex", flexDirection: "column", gap: 4, fontSize: 13 }}>Dzialka / GPZ<input type="text" value={newCadastral} onChange={(e) => setNewCadastral(e.target.value)} placeholder="dzialka" style={{ minHeight: 36, padding: "6px 10px", borderRadius: 6, border: "1px solid #d1d5db", background: "#fff" }} /><input type="text" value={newSubstation} onChange={(e) => setNewSubstation(e.target.value)} placeholder="GPZ" style={{ minHeight: 36, padding: "6px 10px", borderRadius: 6, border: "1px solid #d1d5db", background: "#fff" }} /></label><label style={{ display: "flex", flexDirection: "column", gap: 4, fontSize: 13 }}>Notatka<input type="text" value={newNotes} onChange={(e) => setNewNotes(e.target.value)} style={{ minHeight: 36, padding: "6px 10px", borderRadius: 6, border: "1px solid #d1d5db", background: "#fff" }} /></label><div style={{ gridColumn: "1 / -1", display: "flex", justifyContent: "flex-end" }}><button type="submit" style={{ minHeight: 36, padding: "6px 14px", borderRadius: 8, border: "none", background: "#0f766e", color: "#fff", fontWeight: 600, fontSize: 13, cursor: "pointer" }}>Dodaj do stolu</button></div></form>)}
      <section
        aria-label="\u0179r\u00F3d\u0142o sygna\u0142u"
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
          Wojew\u00F3dztwo
          <select value={voivodeshipFilter} onChange={(e) => setVoivodeshipFilter(e.target.value)} style={{ padding: "6px 12px", minHeight: 36, borderRadius: 6, border: "1px solid #d1d5db", background: "#fff" }}>
            {voivodeships.map((v) => (
              <option key={v} value={v}>
                {v === "wszystkie" ? "Wszystkie wojew\u00F3dztwa" : v}
              </option>
            ))}
          </select>
        </label>

        <label style={{ display: "flex", flexDirection: "column", gap: 4, fontSize: 13 }}>
          Szukaj (gmina, dzia\u0142ka, GPZ, gleba, notatka)<input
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
          Tylko sygna\u0142y z TED</label>
            <select
              value={selectedSource}
              onChange={(e) => handleSelectSource(e.target.value)}
              aria-label="\u0179r\u00F3d\u0142o sygna\u0142u"
              className="rounded border px-2.5 py-1 text-sm"
            >
              <option value="ALL">Wszystkie \u017Ar\u00F3d\u0142a</option>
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
              Wyczy\u015B\u0107 filtry
            </button>
      </section>

      <div style={{ display: "flex", flexDirection: "column", gap: 18 }}>
        {filteredDeals.length === 0 ? (
          <p style={{ padding: 16, border: "1px solid #e5e7eb", borderRadius: 8 }}>
            Brak projekt\u00F3w spe\u0142niaj\u0105cych wybrane filtry.
          </p>
        ) : (
          filteredDeals.map((deal) => {
            const pendingMilestones = getPendingMilestones(deal);
            const pendingSiteChecks = getPendingSiteChecks(deal);
            const blockedPillars = getBlockedPillars(deal);
            const dealSource = detectDealSource(deal);
            const mapHref = buildMapHref(deal);

            const [showNewDealForm, setShowNewDealForm] = useState(false);
  const [newTitle, setNewTitle] = useState("");
  const [newTech, setNewTech] = useState<TechKind>("bess");
  const [newMunicipality, setNewMunicipality] = useState("");
  const [newCadastral, setNewCadastral] = useState("");
  const [newSubstation, setNewSubstation] = useState("");
  const [newNotes, setNewNotes] = useState("");
  function handleCreateDeal(e: React.FormEvent) {
    e.preventDefault();
    const t = newTitle.trim(), m = newMunicipality.trim();
    if (!t || !m) return;
    const d = new Date().toISOString().slice(0, 10), k = Date.now().toString(36);
    const item: InvestmentDeal = { id: "deal-" + k, title: t, tech: newTech, stage: "parcel_screening", gmina: { teryt: "", municipality: m, voivodeship: "zachodniopomorskie", demandTrendScore: 60, gridPressureScore: 60, largeLoadSignals: [], recentTenderCount: 0, updatedAt: d }, parcel: { id: "parcel-" + k, teryt: "", municipality: m, voivodeship: "zachodniopomorskie", cadastralId: newCadastral.trim() || "do uzupelnienia", areaHa: 2.5, soilClass: "do sprawdzenia", transactionMode: "both", ownerKind: "private", techFit: { pv: newTech === "pv" ? "met" : "verify", wind: newTech === "wind" ? "met" : "verify", bess: newTech === "bess" ? "met" : "verify" }, siteChecks: [{ id: "sc-" + k + "-1", kind: "soil_geotech", label: "Wstepna wizja lokalna", status: "planned" }], fact: { source: "Wpis reczny", observedAt: d, confidence: "raw_signal" } }, grid: { id: "grid-" + k, substationName: newSubstation.trim() || "Wezel / GPZ", operator: "OSD", direction: newTech === "bess" ? "bidirectional" : "generation", queueRisk: "verify", milestones: [{ id: "gm-" + k + "-1", label: "Weryfikacja MPZP / WZ i przylacza", completed: false }], fact: { source: "Harmonogram wlasny", observedAt: d, confidence: "estimated" } }, offtake: { id: "off-" + k, tech: newTech, curtailmentRisk: "verify", storageColocationHelpful: newTech !== "bess", options: [], fact: { source: "Wstepna analiza", observedAt: d, confidence: "estimated" } }, pillars: { land: { status: "verify", summary: "Do weryfikacji", facts: [] }, permitting: { status: "verify", summary: "Do sprawdzenia", facts: [] }, grid: { status: "verify", summary: "Wstepny etap", facts: [] }, offtake: { status: "verify", summary: "Do dobrania", facts: [] } }, userNotes: newNotes.trim(), updatedAt: d };
    setDeals((prev) => [item, ...prev]);
    setNewTitle(""); setNewMunicipality(""); setNewCadastral(""); setNewSubstation(""); setNewNotes(""); setShowNewDealForm(false);
  }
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
                    \u0179r\u00F3d\u0142o: {dealSource}
                  </span>
                  
                </div>                <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 12, marginBottom: 10, flexWrap: "wrap" }}>
                  <span style={{ fontSize: 12, color: "#cbd5e1" }}>
                    Lokalizacja: <strong>{deal.gmina.municipality || "\u2014"}</strong> ({deal.gmina.voivodeship || "\u2014"})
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
                    Poka\u017C na mapie (/mapa)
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
                      {deal.gmina.teryt ? ` \u00B7 TERYT ${deal.gmina.teryt}` : ""} \u00B7 Aktualizacja: {deal.updatedAt}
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
                  <span>Sygna\u0142 popytu: <strong>{deal.gmina.demandTrendScore}/100</strong></span>
                  <span>Aktywno\u015B\u0107 sieci/GPZ: <strong>{deal.gmina.gridPressureScore}/100</strong></span>
                  <span>Otwarte kroki przy\u0142\u0105cza: <strong>{pendingMilestones.length}</strong></span>
                  <span>Otwarte pr\u00F3by/badania gruntu: <strong>{pendingSiteChecks.length}</strong></span>
                  <span>Blokady filar\u00F3w: <strong>{blockedPillars.length}</strong></span>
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
                    <h3 style={{ margin: "0 0 8px", fontSize: 15 }}>1. Grunt i pr\u00F3by terenowe</h3>
                    <p style={{ margin: "0 0 6px", fontSize: 13 }}>
                      Status filaru: <strong>{CONDITION_LABELS[deal.pillars.land.status]}</strong> \u2014 {deal.pillars.land.summary}
                    </p>
                    {deal.parcel && (
                      <div style={{ fontSize: 13, color: "#374151" }}>
                        <div>Tryb: {deal.parcel.transactionMode === "lease" ? "Dzier\u017Cawa" : deal.parcel.transactionMode === "sale" ? "Zakup" : "Zakup / dzier\u017Cawa"}</div>
                        {deal.parcel.areaHa !== undefined && <div>Powierzchnia: {deal.parcel.areaHa} ha</div>}
                        {deal.parcel.soilClass && <div>Klasa gleby: {deal.parcel.soilClass}</div>}
                        {deal.parcel.cadastralId && <div>Oznaczenie: {deal.parcel.cadastralId}</div>}
                        <div style={{ marginTop: 6 }}>
                          <strong>Pr\u00F3by gleby i badania w terenie:</strong>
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
                    <h3 style={{ margin: "0 0 8px", fontSize: 15 }}>2. Prawo i przy\u0142\u0105cze (dokumenty)</h3>
                    <p style={{ margin: "0 0 6px", fontSize: 13 }}>
                      Prawo: <strong>{CONDITION_LABELS[deal.pillars.permitting.status]}</strong> \u00B7 Przy\u0142\u0105cze: <strong>{CONDITION_LABELS[deal.pillars.grid.status]}</strong>
                    </p>
                    <div style={{ fontSize: 13, color: "#374151" }}>
                      <div>W\u0119ze\u0142 / GPZ: {deal.grid.substationName ?? "do wskazania"} ({deal.grid.operator ?? "\u2014"})</div>
                      <div>Kierunek: {deal.grid.direction} \u00B7 Ryzyko kolejki: {CONDITION_LABELS[deal.grid.queueRisk]}</div>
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
                    <h3 style={{ margin: "0 0 8px", fontSize: 15 }}>3. Popyt w gminie i sprzeda\u017C energii</h3>
                    <p style={{ margin: "0 0 6px", fontSize: 13 }}>
                      Sprzeda\u017C: <strong>{CONDITION_LABELS[deal.pillars.offtake.status]}</strong> \u00B7 Ryzyko ogranicze\u0144: <strong>{CONDITION_LABELS[deal.offtake.curtailmentRisk]}</strong>
                    </p>
                    <div style={{ fontSize: 13, color: "#374151" }}>
                      <div>Sygna\u0142y popytu / odbioru: {deal.gmina.largeLoadSignals.join(", ") || "brak"}</div>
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
                    Twoje notatki do decyzji (w\u0142asne za\u0142o\u017Cenia, kontakt, ryzyka):<textarea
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
              </article>
            );
          })
        )}
      </div>
    </main>
  );
}
