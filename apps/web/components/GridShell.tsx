import React from "react";
import "../app/cockpit.css";

type Props = {
  active: "home" | "przetargi" | "mapa";
  demo: boolean;
  left?: React.ReactNode;
  center: React.ReactNode;
  right?: React.ReactNode;
  kpis?: { label: string; value: string; accent?: string }[];
};

const MODULES = [
  { key: "home", label: "Przegląd", href: "/", always: true },
  { key: "przetargi", label: "Przetargi", href: "/przetargi", always: true },
  { key: "mapa", label: "Mapa", href: "/mapa", always: true },
  { key: "prognozy", label: "Prognozy", href: "/pse", always: false },
  { key: "projekty", label: "Projekty", href: "/projekty", always: false },
  { key: "alerty", label: "Alerty", href: "/powiadomienia", always: false },
];

export function GridShell({ active, demo, left, center, right, kpis }: Props) {
  return (
    <div className="ga-shell">
      <header className="ga-topbar">
        <div className="ga-brand">
          <span>GRID ATLAS</span>
          <span className="ga-badge">{demo ? "DEMO" : "LIVE"}</span>
        </div>
        <nav className="ga-nav" aria-label="Moduły">
          {MODULES.map((m) =>
            m.always || !demo ? (
              <a key={m.key} href={m.href} data-active={active === m.key ? "true" : "false"}>
                {m.label}
              </a>
            ) : (
              <span key={m.key} data-muted="true" title="Wkrótce">
                {m.label}
              </span>
            )
          )}
        </nav>
      </header>

      <div className="ga-grid3">
        <aside className="ga-panel">{left ?? <h2>Panel</h2>}</aside>
        <main className="ga-panel">{center}</main>
        <aside className="ga-panel">{right ?? <h2>Podsumowanie</h2>}</aside>
      </div>

      {kpis && kpis.length > 0 && (
        <section className="ga-kpi-row" aria-label="Wskaźniki">
          {kpis.map((k) => (
            <div key={k.label} className="ga-kpi">
              <div className="ga-kpi-val" style={k.accent ? { color: k.accent } : undefined}>
                {k.value}
              </div>
              <div className="ga-kpi-lbl">{k.label}</div>
            </div>
          ))}
        </section>
      )}
    </div>
  );
}
