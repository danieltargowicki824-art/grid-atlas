"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";
import L from "leaflet";
import "leaflet/dist/leaflet.css";
import "./poland-atlas-map.css";
import { VOIV_EVIDENCE, DEFAULT_EVIDENCE } from "../lib/evidence";

export type DemandLevel = "low" | "medium" | "high";
export type TechLayer = "tenders" | "bess" | "grid" | "pv_wind";
export type HorizonMode = "now" | "forecast";

export interface MapMarkerPoint {
  id: string;
  name: string;
  voivodeship: string;
  county: string;
  municipality: string;
  lat: number;
  lng: number;
  score: number;
  forecastScore?: number;
  level: DemandLevel;
  type: TechLayer;
  details: string;
}

interface CountyMeta {
  name: string;
  gminy: string[];
  lat: number;
  lng: number;
  now: number;
  next: number;
}

interface VoivMeta {
  now: number;
  next: number;
  note: string;
  counties: CountyMeta[];
}

const VOIV_META: Record<string, VoivMeta> = {
  "mazowieckie": { now: 88, next: 94, note: "Deficyt mocy, BESS, DC", counties: [{ name: "warszawski zachodni", gminy: ["Ożarów Maz.", "Błonie"], lat: 52.21, lng: 20.80, now: 90, next: 95 }] },
  "śląskie": { now: 84, next: 89, note: "Przemysł i SN", counties: [{ name: "katowicki", gminy: ["Katowice"], lat: 50.26, lng: 19.02, now: 86, next: 91 }] },
  "dolnośląskie": { now: 77, next: 86, note: "Fabryki i GPZ", counties: [{ name: "wrocławski", gminy: ["Kobierzyce"], lat: 51.02, lng: 16.93, now: 83, next: 90 }] },
  "małopolskie": { now: 73, next: 79, note: "Piki cenowe", counties: [{ name: "krakowski", gminy: ["Skawina"], lat: 50.03, lng: 19.82, now: 76, next: 82 }] },
  "wielkopolskie": { now: 64, next: 75, note: "Wzrost BESS", counties: [{ name: "poznański", gminy: ["Suchy Las"], lat: 52.48, lng: 16.89, now: 71, next: 80 }] },
  "łódzkie": { now: 62, next: 72, note: "Węzeł centralny", counties: [{ name: "łódzki wschodni", gminy: ["Rzgów"], lat: 51.66, lng: 19.49, now: 68, next: 76 }] },
  "podkarpackie": { now: 58, next: 67, note: "Lokalne SN", counties: [{ name: "rzeszowski", gminy: ["Głogów Młp."], lat: 50.15, lng: 21.96, now: 63, next: 71 }] },
  "opolskie": { now: 55, next: 63, note: "Ocena GPZ", counties: [{ name: "opolski", gminy: ["Ozimek"], lat: 50.67, lng: 18.21, now: 59, next: 66 }] },
  "świętokrzyskie": { now: 51, next: 58, note: "Stabilnie", counties: [{ name: "kielecki", gminy: ["Nowiny"], lat: 50.80, lng: 20.58, now: 55, next: 61 }] },
  "kujawsko-pomorskie": { now: 48, next: 57, note: "Punktowo", counties: [{ name: "bydgoski", gminy: ["Solec Kuj."], lat: 53.08, lng: 18.22, now: 53, next: 60 }] },
  "lubuskie": { now: 42, next: 50, note: "Średnio", counties: [{ name: "zielonogórski", gminy: ["Sulechów"], lat: 52.08, lng: 15.62, now: 46, next: 54 }] },
  "lubelskie": { now: 38, next: 47, note: "Niższy popyt", counties: [{ name: "lubelski", gminy: ["Świdnik"], lat: 51.22, lng: 22.69, now: 43, next: 51 }] },
  "pomorskie": { now: 36, next: 54, note: "Nadwyżka wiatru", counties: [{ name: "słupski", gminy: ["Słupsk"], lat: 54.46, lng: 17.03, now: 45, next: 58 }] },
  "warmińsko-mazurskie": { now: 33, next: 42, note: "Ograniczenia SN", counties: [{ name: "olsztyński", gminy: ["Dobre Miasto"], lat: 53.99, lng: 20.60, now: 38, next: 46 }] },
  "zachodniopomorskie": { now: 31, next: 46, note: "Wiatr + BESS", counties: [{ name: "goleniowski", gminy: ["Goleniów"], lat: 53.56, lng: 14.83, now: 39, next: 50 }] },
  "podlaskie": { now: 29, next: 36, note: "Niski priorytet", counties: [{ name: "białostocki", gminy: ["Choroszcz"], lat: 53.14, lng: 22.98, now: 33, next: 40 }] }
};

function normVoiv(raw?: string): string {
  if (!raw) return "";
  const cleaned = raw
    .toLowerCase()
    .replace(/^województwo\s+/i, "")
    .trim();
  const map: Record<string, string> = {
    slaskie: "śląskie",
    dolnoslaskie: "dolnośląskie",
    malopolskie: "małopolskie",
    lodzkie: "łódzkie",
    swietokrzyskie: "świętokrzyskie",
    "warminsko-mazurskie": "warmińsko-mazurskie"
  };
  return map[cleaned] ?? cleaned;
}

function titleVoiv(key: string): string {
  if (!key) return "Województwo";
  return key
    .split("-")
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
    .join("-");
}

const FALLBACK_GEO: GeoJSON.FeatureCollection = {
  type: "FeatureCollection",
  features: [
    ["zachodniopomorskie", [[[14.1, 53.9], [16.9, 54.4], [16.9, 53.0], [14.5, 52.7], [14.1, 53.9]]]],
    ["pomorskie", [[[16.9, 54.4], [19.6, 54.5], [19.5, 53.5], [16.9, 53.5], [16.9, 54.4]]]],
    ["warmińsko-mazurskie", [[[19.5, 54.4], [22.8, 54.4], [22.8, 53.2], [19.5, 53.3], [19.5, 54.4]]]],
    ["podlaskie", [[[21.6, 54.2], [24.1, 53.9], [23.8, 52.3], [21.8, 52.5], [21.6, 54.2]]]],
    ["lubuskie", [[[14.5, 52.7], [16.1, 52.9], [16.1, 51.4], [14.7, 51.5], [14.5, 52.7]]]],
    ["wielkopolskie", [[[15.8, 53.5], [18.9, 53.4], [18.9, 51.3], [16.1, 51.4], [15.8, 53.5]]]],
    ["kujawsko-pomorskie", [[[17.3, 53.6], [19.8, 53.6], [19.7, 52.4], [17.5, 52.5], [17.3, 53.6]]]],
    ["mazowieckie", [[[19.4, 53.4], [23.1, 53.2], [22.9, 51.1], [19.6, 51.2], [19.4, 53.4]]]],
    ["łódzkie", [[[18.1, 52.3], [20.7, 52.3], [20.6, 50.9], [18.2, 51.0], [18.1, 52.3]]]],
    ["dolnośląskie", [[[14.8, 51.7], [17.7, 51.8], [17.5, 50.1], [15.0, 50.3], [14.8, 51.7]]]],
    ["opolskie", [[[16.9, 51.2], [18.7, 51.1], [18.5, 50.2], [17.0, 50.3], [16.9, 51.2]]]],
    ["śląskie", [[[18.0, 51.1], [20.0, 51.0], [19.8, 49.4], [18.2, 49.6], [18.0, 51.1]]]],
    ["świętokrzyskie", [[[19.8, 51.3], [21.8, 51.3], [21.6, 50.2], [19.9, 50.3], [19.8, 51.3]]]],
    ["lubelskie", [[[21.6, 52.4], [24.1, 52.0], [24.0, 50.2], [21.8, 50.4], [21.6, 52.4]]]],
    ["małopolskie", [[[19.2, 50.5], [21.5, 50.4], [21.3, 49.1], [19.4, 49.2], [19.2, 50.5]]]],
    ["podkarpackie", [[[21.1, 50.7], [23.5, 50.5], [22.9, 49.0], [21.3, 49.2], [21.1, 50.7]]]]
  ].map(([name, coords]) => ({
    type: "Feature" as const,
    properties: { name: name as string },
    geometry: { type: "Polygon" as const, coordinates: coords as number[][][] }
  }))
};

const DEMO_POINTS: MapMarkerPoint[] = [
  { id: "1", name: "BESS + GPZ", voivodeship: "mazowieckie", county: "warszawski zachodni", municipality: "Ożarów Maz.", lat: 52.21, lng: 20.80, score: 88, forecastScore: 94, level: "high", type: "bess", details: "Wysoki spread RDN i deficyt mocy." },
  { id: "2", name: "Przetarg OZE", voivodeship: "śląskie", county: "katowicki", municipality: "Katowice", lat: 50.26, lng: 19.02, score: 82, forecastScore: 89, level: "high", type: "tenders", details: "Strefa przemysłowa i SN." },
  { id: "3", name: "Węzeł WN/SN", voivodeship: "wielkopolskie", county: "poznański", municipality: "Suchy Las", lat: 52.48, lng: 16.89, score: 61, forecastScore: 75, level: "medium", type: "grid", details: "Korytarz przesyłowy SN." },
  { id: "4", name: "Klaster Wiatr", voivodeship: "pomorskie", county: "słupski", municipality: "Słupsk", lat: 54.46, lng: 17.03, score: 34, forecastScore: 54, level: "low", type: "pv_wind", details: "Nadwyżki wiatrowe i potencjał BESS." }
];

function colorFor(score: number): string {
  if (score >= 70) return "#ef4444";
  if (score >= 40) return "#eab308";
  return "#22c55e";
}

export default function PolandAtlasMap({
  moduleTitle = "GRID-ATLAS — Mapa Inwestycyjna",
  points = DEMO_POINTS,
  energyPrices = { buyPrice: 468, sellPrice: 312, updatedAt: "RDN" }
}: {
  defaultLayer?: TechLayer;
  moduleTitle?: string;
  points?: MapMarkerPoint[];
  energyPrices?: { buyPrice: number; sellPrice: number; updatedAt: string };
}) {
  const elRef = useRef<HTMLDivElement | null>(null);
  const mapRef = useRef<L.Map | null>(null);
  const polyRef = useRef<L.GeoJSON | null>(null);
  const dotsRef = useRef<L.LayerGroup | null>(null);

  const [horizon, setHorizon] = useState<HorizonMode>("now");
  const [layerFilter, setLayerFilter] = useState<TechLayer | "all">("all");
  const [voiv, setVoiv] = useState<string | null>(null);
  const [county, setCounty] = useState<string | null>(null);
  const [geoSource, setGeoSource] = useState<"file" | "fallback">("fallback");
  const [geo, setGeo] = useState<GeoJSON.FeatureCollection>(FALLBACK_GEO);

  useEffect(() => {
    fetch("/geo/voivodeships.geojson")
      .then((r) => (r.ok ? r.json() : null))
      .then((d: GeoJSON.FeatureCollection | null) => {
        if (d && Array.isArray(d.features) && d.features.length > 0) {
          setGeo(d);
          setGeoSource("file");
        }
      })
      .catch(() => {});
  }, []);

  useEffect(() => {
    if (!elRef.current || mapRef.current) return;
    const m = L.map(elRef.current, {
      attributionControl: false,
      zoomSnap: 0.25,
      preferCanvas: true
    }).setView([52.0693, 19.4803], 6);

    L.tileLayer("https://tile.openstreetmap.org/{z}/{x}/{y}.png", { maxZoom: 18, className: "ga-dark-tiles", opacity: 0.72 }).addTo(m);
    dotsRef.current = L.layerGroup().addTo(m);
    mapRef.current = m;
    const container = m.getContainer();
    const ro = new ResizeObserver(() => {
      m.invalidateSize({ animate: false });
    });
    ro.observe(container);

    return () => {
      ro.disconnect();
      m.remove();
      mapRef.current = null;
    };
  }, []);

  useEffect(() => {
    const m = mapRef.current;
    if (!m) return;

    if (polyRef.current) {
      m.removeLayer(polyRef.current);
      polyRef.current = null;
    }

    polyRef.current = L.geoJSON(geo, {
      style: (feature) => {
        const props = (feature?.properties ?? {}) as Record<string, unknown>;
        const rawName = String(props.name ?? props.nazwa ?? props.VARNAME_1 ?? "");
        const key = normVoiv(rawName);
        const meta = VOIV_META[key];
        const score = meta ? (horizon === "now" ? meta.now : meta.next) : 50;
        const isSelected = voiv === key;

        return {
          color: isSelected ? "#38bdf8" : "#1e293b",
          weight: isSelected ? 2.5 : 1,
          fillColor: colorFor(score),
          fillOpacity: voiv ? (isSelected ? 0.38 : 0.10) : 0.28
        };
      },
      onEachFeature: (feature, layer) => {
        const props = (feature?.properties ?? {}) as Record<string, unknown>;
        const rawName = String(props.name ?? props.nazwa ?? props.VARNAME_1 ?? "");
        const key = normVoiv(rawName);
        const meta = VOIV_META[key];
        const score = meta ? (horizon === "now" ? meta.now : meta.next) : 50;
        const label = titleVoiv(key);

        layer.bindTooltip(
          `<b>${label}</b> · ${score}/100${meta ? `<br/>${meta.note}` : ""}`,
          { sticky: true }
        );

        layer.on("click", (e) => {
          setVoiv(key);
          setCounty(null);
          const bounds = (e.target as L.Polygon).getBounds?.();
          if (bounds?.isValid()) {
            m.fitBounds(bounds.pad(0.2));
          }
        });
      }
    }).addTo(m);
  }, [geo, horizon, voiv]);

  const filteredPoints = useMemo(() => {
    return points.filter((p) => {
      const pVoiv = normVoiv(p.voivodeship);
      if (voiv && pVoiv !== voiv) return false;
      if (layerFilter !== "all" && p.type !== layerFilter) return false;
      return true;
    });
  }, [points, voiv, layerFilter]);

  useEffect(() => {
    const g = dotsRef.current;
    const m = mapRef.current;
    if (!g || !m) return;
    g.clearLayers();

    filteredPoints.forEach((p) => {
      const score = horizon === "now" ? p.score : (p.forecastScore ?? p.score);
      L.circleMarker([p.lat, p.lng], {
        radius: 7,
        fillColor: colorFor(score),
        color: "#f8fafc",
        weight: 2,
        fillOpacity: 0.95
      })
        .bindTooltip(`<b>${p.name}</b> · ${score}/100<br/>${p.municipality}`)
        .on("click", () => {
          const pVoiv = normVoiv(p.voivodeship);
          setVoiv(pVoiv);
          setCounty(p.county);
          m.setView([p.lat, p.lng], 9);
        })
        .addTo(g);
      L.marker([p.lat, p.lng], { icon: L.divIcon({ className: "ga-city-label", html: p.municipality, iconSize: [120, 16], iconAnchor: [-8, 8] }), interactive: false }).addTo(g);
    });
  }, [filteredPoints, horizon]);

  const activeMeta = voiv ? VOIV_META[voiv] : undefined;
  const counties = activeMeta?.counties ?? [];
  const spread = energyPrices.buyPrice - energyPrices.sellPrice;

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
      <div
        style={{
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
          padding: "12px 16px",
          borderRadius: 12,
          background: "#0f172a",
          border: "1px solid #1e293b",
          color: "#f8fafc",
          flexWrap: "wrap",
          gap: 8
        }}
      >
        <div>
          <strong>{moduleTitle}</strong>
          <div style={{ fontSize: 12, color: "#94a3b8" }}>
            Źródło granic: {geoSource === "file" ? "public/geo/voivodeships.geojson" : "awaryjny kontur"} · {energyPrices.updatedAt}
          </div>
        </div>
        <div style={{ fontSize: 13 }}>
          Spread RDN: <b style={{ color: "#38bdf8" }}>+{spread} zł/MWh</b>
        </div>
      </div>

      <div style={{ display: "flex", gap: 8, flexWrap: "wrap", alignItems: "center" }}>
        <button type="button" onClick={() => setHorizon("now")} style={{ padding: "6px 12px", borderRadius: 8, border: "1px solid #334155", background: horizon === "now" ? "#1d4ed8" : "#0f172a", color: "#f8fafc", cursor: "pointer" }}>
          TERAZ
        </button>
        <button type="button" onClick={() => setHorizon("forecast")} style={{ padding: "6px 12px", borderRadius: 8, border: "1px solid #334155", background: horizon === "forecast" ? "#1d4ed8" : "#0f172a", color: "#f8fafc", cursor: "pointer" }}>
          BĘDZIE
        </button>
        <button
          type="button"
          onClick={() => {
            setVoiv(null);
            setCounty(null);
            setLayerFilter("all");
            mapRef.current?.setView([52.0693, 19.4803], 6);
          }}
          style={{ padding: "6px 12px", borderRadius: 8, border: "1px solid #334155", background: "#0f172a", color: "#f8fafc", cursor: "pointer" }}
        >
          Polska
        </button>

        {(["all", "bess", "grid", "tenders", "pv_wind"] as const).map((layer) => (
          <button
            key={layer}
            type="button"
            onClick={() => setLayerFilter(layer)}
            style={{ padding: "6px 10px", borderRadius: 8, border: "1px solid #334155", background: layerFilter === layer ? "#334155" : "#0b1220", color: "#e2e8f0", cursor: "pointer", fontSize: 12 }}
          >
            {layer === "all" ? "Wszystkie" : layer.toUpperCase()}
          </button>
        ))}

        {voiv && (
          <span style={{ fontSize: 13, color: "#cbd5e1" }}>
            / <b>{titleVoiv(voiv)}</b>
            {county ? ` / ${county}` : ""}
          </span>
        )}
      </div>

      <div style={{ display: "grid", gridTemplateColumns: "minmax(0, 1fr) 280px", gap: 12 }}>
        <div
          style={{
            height: 520,
            borderRadius: 12,
            overflow: "hidden",
            border: "1px solid #1e293b",
            background: "radial-gradient(circle at 50% 45%, #111c33 0%, #070d19 75%)"
          }}
        >
          <div ref={elRef} style={{ width: "100%", height: "100%" }} />
        </div>

        <aside
          style={{
            borderRadius: 12,
            border: "1px solid #1e293b",
            background: "#0f172a",
            padding: 14,
            color: "#f8fafc",
            display: "flex",
            flexDirection: "column",
            gap: 12
          }}
        >
          <div style={{ fontSize: 13, fontWeight: 600 }}>Legenda (0–100)</div>
          <div style={{ display: "flex", flexDirection: "column", gap: 6, fontSize: 12, color: "#cbd5e1" }}>
            <div><span style={{ color: "#ef4444" }}>■</span> 70–100: wysoki priorytet</div>
            <div><span style={{ color: "#eab308" }}>■</span> 40–69: umiarkowany</div>
            <div><span style={{ color: "#22c55e" }}>■</span> 0–39: nadwyżka / niższy</div>
          </div>

          <hr style={{ borderColor: "#1e293b", width: "100%" }} />

          {voiv && activeMeta ? (
            <div style={{ display: "flex", flexDirection: "column", gap: 8, fontSize: 13 }}>
              <div style={{ fontWeight: 700, fontSize: 15 }}>{titleVoiv(voiv)}</div>
              <div style={{ color: "#94a3b8" }}>{activeMeta.note}</div>
              <div>
                Wynik ({horizon === "now" ? "TERAZ" : "BĘDZIE"}):{" "}
                <b>{horizon === "now" ? activeMeta.now : activeMeta.next}/100</b>
              </div>
              {counties.length > 0 && (
                <div style={{ display: "flex", flexDirection: "column", gap: 6 }}>
                  <div style={{ fontSize: 12, color: "#94a3b8" }}>Powiaty i gminy:</div>
                  {counties.map((c) => (
                    <button
                      key={c.name}
                      type="button"
                      onClick={() => {
                        setCounty(c.name);
                        mapRef.current?.setView([c.lat, c.lng], 10);
                      }}
                      style={{
                        textAlign: "left",
                        padding: "8px 10px",
                        borderRadius: 8,
                        border: "1px solid #334155",
                        background: county === c.name ? "#1e293b" : "#0b1220",
                        color: "#f8fafc",
                        cursor: "pointer",
                        fontSize: 12
                      }}
                    >
                      <div><b>{c.name}</b> ({horizon === "now" ? c.now : c.next})</div>
                      <div style={{ color: "#94a3b8" }}>{c.gminy.join(", ")}</div>
                    </button>
                  ))}
                </div>
              )}
            </div>
          ) : (
            <div style={{ fontSize: 13, color: "#94a3b8" }}>
              Kliknij województwo lub punkt na mapie, aby zobaczyć powiaty, gminy i wynik.
            </div>
          )}

          <hr style={{ borderColor: "#1e293b", width: "100%" }} />

          <div style={{ display: "flex", flexDirection: "column", gap: 6 }}>
            <div style={{ fontSize: 12, color: "#94a3b8" }}>Punkty ({filteredPoints.length})</div>
            {filteredPoints.map((p) => (
              <div key={p.id} style={{ fontSize: 12, padding: "6px 8px", borderRadius: 8, background: "#0b1220", border: "1px solid #1e293b" }}>
                <b>{p.name}</b> · {p.municipality}
                <div style={{ color: "#94a3b8" }}>{p.details}</div>
              </div>
            ))}
          </div>
          <section style={{ display: "flex", flexDirection: "column", gap: 6 }}>
    <div style={{ fontSize: 12, color: "#94a3b8" }}>Dowody i źródła</div>
    {(voiv ? (VOIV_EVIDENCE[voiv.toLowerCase()] ?? DEFAULT_EVIDENCE) : DEFAULT_EVIDENCE).map((ev, idx) => (
      <div
        key={idx}
        style={{
          fontSize: 12,
          padding: "8px 10px",
          borderRadius: 8,
          background: "#0b1220",
          border: "1px solid #1e293b",
          display: "flex",
          flexDirection: "column",
          gap: 3
        }}
      >
        <div style={{ display: "flex", justifyContent: "space-between", gap: 8 }}>
          <strong style={{ color: "#f8fafc" }}>{ev.title}</strong>
          <span style={{ color: "#38bdf8", whiteSpace: "nowrap" }}>{ev.publishedAt}</span>
        </div>
        <div style={{ color: "#94a3b8" }}>{ev.publisher} · {ev.kind === "official_doc" ? "Dokument oficjalny" : ev.kind === "api_feed" ? "Feed API" : "Model / szacunek"}</div>
        <div style={{ color: "#cbd5e1" }}>{ev.summary}</div>
        {ev.url && (
          <a href={ev.url} target="_blank" rel="noreferrer" style={{ color: "#38bdf8", textDecoration: "underline", marginTop: 2 }}>
            Otwórz źródło
          </a>
        )}
      </div>
    ))}
  </section>
</aside>
      </div>
    </div>
  );
}







