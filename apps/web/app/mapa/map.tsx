"use client";
import { useEffect, useRef } from "react";
import "leaflet/dist/leaflet.css";

export type MapItem = { title: string; url: string; deadline: string; score?: number; matchedBucket?: string };
export type MapPoint = { name: string; lat: number; lon: number; items: MapItem[] };

export default function PlMap({ points }: { points: MapPoint[] }) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    let map: import("leaflet").Map | undefined;
    let cancelled = false;
    (async () => {
      const L = (await import("leaflet")).default;
      if (cancelled || !ref.current) return;
      map = L.map(ref.current).setView([52.0, 19.4], 6);
      L.tileLayer("https://tile.openstreetmap.org/{z}/{x}/{y}.png", {
        maxZoom: 12,
        attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>',
      }).addTo(map);
      for (const p of points) {
        const marker = L.circleMarker([p.lat, p.lon], {
          radius: 7 + Math.min(10, p.items.length * 2),
          color: "#338ced",
          weight: 2,
          fillOpacity: 0.45,
        }).addTo(map);
        // Treść budujemy przez textContent, bo tytuły pochodzą z zewnątrz
        const box = document.createElement("div");
        const head = document.createElement("strong");
        const topScore = Math.max(0, ...p.items.map((x) => x.score ?? 0));
        head.textContent = `${p.name}: ${p.items.length} (max GRID PREDICT: ${topScore} pkt)`;
        box.appendChild(head);
        for (const it of p.items.slice(0, 8)) {
          const row = document.createElement("div");
          const a = document.createElement("a");
          a.href = it.url;
          a.target = "_blank";
          a.rel = "noreferrer";
          a.textContent = it.title.length > 90 ? it.title.slice(0, 90) + "…" : it.title;
          row.appendChild(a);
          const d = document.createElement("div");
          const predictMeta = typeof it.score === "number" ? ` · GRID PREDICT: ${it.score} pkt (${it.matchedBucket ?? "OTHER"})` : "";
          d.textContent = `${it.deadline}${predictMeta}`;
          d.style.fontSize = "12px";
          row.appendChild(d);
          box.appendChild(row);
        }
        marker.bindPopup(box, { maxWidth: 320 });
      }
    })();
    const ro = typeof ResizeObserver !== "undefined" && ref.current
      ? new ResizeObserver(() => { map?.invalidateSize({ animate: false }); })
      : null;
    if (ro && ref.current) ro.observe(ref.current);
    return () => {
      cancelled = true;
      ro?.disconnect();
      map?.remove();
    };
  }, [points]);
  return <div ref={ref} style={{ minHeight: 620, height: "calc(100vh - 230px)", width: "100%", borderRadius: 8 }} role="img" aria-label="Mapa Polski z punktami przetargów" />;
}