"use client";
import dynamic from "next/dynamic";
import type { MapMarkerPoint, TechLayer } from "./PolandAtlasMap";

const PolandAtlasMap = dynamic(() => import("./PolandAtlasMap"), {
  ssr: false,
  loading: () => (
    <div style={{ padding: 24, borderRadius: 12, background: "#0f172a", color: "#e2e8f0" }}>
      Ładowanie mapy GRID-ATLAS...
    </div>
  )
});

export default function PolandAtlasMapClient(props: {
  defaultLayer?: TechLayer;
  moduleTitle?: string;
  points?: MapMarkerPoint[];
  energyPrices?: { buyPrice: number; sellPrice: number; updatedAt: string };
}) {
  return <PolandAtlasMap {...props} />;
}
