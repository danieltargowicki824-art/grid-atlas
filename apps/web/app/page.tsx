export const dynamic = "force-dynamic";

const isDemo = process.env.DEMO_MODE !== "0";

const CORE = [
  { code: "GRID SIGNAL", title: "Przetargi", desc: "Ogłoszenia TED, terminy, wartości i filtry.", href: "/przetargi", accent: "#38bdf8" },
  { code: "GRID MAP", title: "Mapa Polski", desc: "Punkty lokalizacji oraz koszyki BESS_OZE i HV_GRID.", href: "/mapa", accent: "#34d399" },
  { code: "GRID PSE", title: "KSE / PSE", desc: "Agregacja, dopasowanie lokalizacji i diagnostyka.", href: "/pse", accent: "#fbbf24" },
] as const;

const ROADMAP = [
  ["GRID PREDICT", "Prognozy", "Zapotrzebowanie na moc i bilans sieci."],
  ["GRID TIMELINE", "Etapy inwestycji", "Ścieżka od zamiaru do realizacji."],
  ["GRID FINDER", "Lokalizacje", "Wyszukiwanie miejsc pod inwestycję."],
  ["GRID SCORE", "Ocena", "Punktacja lokalizacji i potencjału."],
  ["GRID OPPORTUNITY", "Szanse", "Pakiety i szanse biznesowe."],
  ["GRID AI", "Asystent", "Wsparcie analityczne."],
  ["GRID REPORT", "Raporty", "Zestawienia i eksporty."],
  ["GRID GUARDIAN", "Alerty", "Monitoring i powiadomienia."],
] as const;

const FILTERS = ["BESS_OZE", "HV_GRID", "fotowoltaika", "Gdańsk", "stacja 110 kV"] as const;

export default function Home() {
  return (
    <main style={{ minHeight: "100vh", background: "radial-gradient(circle at 15% 0%, #132238 0%, #090d14 55%, #070a10 100%)", color: "#e6edf3", fontFamily: "system-ui, -apple-system, sans-serif", padding: 24 }}>
      <div style={{ maxWidth: 1200, margin: "0 auto", display: "grid", gap: 18 }}>
        <header style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 12, flexWrap: "wrap", padding: "14px 20px", borderRadius: 16, background: "#101722", border: "1px solid #223349" }}>
          <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
            <span style={{ fontWeight: 800, fontSize: 19, letterSpacing: "0.05em" }}>GRID ATLAS</span>
            <span style={{ fontSize: 11, fontWeight: 700, padding: "3px 9px", borderRadius: 999, background: "#122b44", color: "#67c3ff", border: "1px solid #255682" }}>DEMO</span>
            <span style={{ fontSize: 12, color: "#8da2b8" }}>Rynek: Polska</span>
          </div>
          <nav style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
            <a href="/" style={{ padding: "7px 12px", borderRadius: 8, background: "#1b2d42", color: "#fff", textDecoration: "none", fontSize: 13, fontWeight: 600 }}>Start</a>
            <a href="/przetargi" style={{ padding: "7px 12px", borderRadius: 8, color: "#9fb0c3", textDecoration: "none", fontSize: 13 }}>Przetargi</a>
            <a href="/mapa" style={{ padding: "7px 12px", borderRadius: 8, color: "#9fb0c3", textDecoration: "none", fontSize: 13 }}>Mapa</a>
            {!isDemo ? <a href="/pse" style={{ padding: "7px 12px", borderRadius: 8, color: "#9fb0c3", textDecoration: "none", fontSize: 13 }}>PSE</a> : <span style={{ padding: "7px 12px", borderRadius: 8, color: "#64748b", fontSize: 13, opacity: 0.6 }} title="Wkrótce">PSE</span>}
          </nav>
        </header>

        <section style={{ display: "grid", gap: 12, padding: 18, borderRadius: 16, background: "#101722", border: "1px solid #223349" }}>
          <form action="/przetargi" method="get" style={{ display: "flex", gap: 10, flexWrap: "wrap" }}>
            <input name="q" placeholder="Szukaj przetargu, miasta lub BESS..." style={{ flex: "1 1 320px", padding: "13px 16px", borderRadius: 12, border: "1px solid #2d4766", background: "#0a0f18", color: "#fff", fontSize: 15 }} />
            <button type="submit" style={{ padding: "13px 24px", borderRadius: 12, border: 0, background: "#38bdf8", color: "#04121f", fontWeight: 800, cursor: "pointer" }}>Szukaj</button>
          </form>
          <div style={{ display: "flex", gap: 8, flexWrap: "wrap", alignItems: "center" }}>
            <span style={{ fontSize: 12, color: "#8da2b8" }}>Szybkie filtry:</span>
            {FILTERS.map((tag) => (
              <a key={tag} href={"/przetargi?q=" + encodeURIComponent(tag)} style={{ fontSize: 12, padding: "5px 11px", borderRadius: 999, background: "#0c131f", border: "1px solid #23354c", color: "#cbd5e1", textDecoration: "none" }}>
                {tag}
              </a>
            ))}
          </div>
        </section>

        <section style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(300px, 1fr))", gap: 16 }}>
          {CORE.map((m) => (
            <a key={m.code} href={m.href} style={{ padding: 22, borderRadius: 16, background: "#101722", border: "1px solid #2b5b84", color: "#fff", textDecoration: "none", display: "flex", flexDirection: "column", justifyContent: "space-between", gap: 12 }}>
              <div>
                <div style={{ display: "flex", justifyContent: "space-between", fontSize: 11, fontWeight: 700, color: m.accent }}>
                  <span>{m.code}</span>
                  <span>AKTYWNY</span>
                </div>
                <div style={{ fontSize: 22, fontWeight: 700, marginTop: 8 }}>{m.title}</div>
                <div style={{ fontSize: 14, color: "#9fb0c3", marginTop: 6, lineHeight: 1.5 }}>{m.desc}</div>
              </div>
              <div style={{ fontSize: 13, color: "#67c3ff", fontWeight: 700 }}>Otwórz {m.href} →</div>
            </a>
          ))}
        </section>

        <details style={{ borderRadius: 14, background: "#0d141f", border: "1px solid #1d2b3f", padding: "14px 18px" }}>
          <summary style={{ cursor: "pointer", fontSize: 13, fontWeight: 600, color: "#9fb0c3" }}>
            Roadmap (8 modułów w przygotowaniu)
          </summary>
          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(240px, 1fr))", gap: 10, marginTop: 14 }}>
            {ROADMAP.map(([code, title, desc]) => (
              <div key={code} style={{ padding: 14, borderRadius: 12, background: "#0a0f18", border: "1px solid #182334" }}>
                <div style={{ fontSize: 10, fontWeight: 700, color: "#64748b" }}>{code}</div>
                <div style={{ fontSize: 15, fontWeight: 700, marginTop: 4 }}>{title}</div>
                <div style={{ fontSize: 12, color: "#8da2b8", marginTop: 4 }}>{desc}</div>
              </div>
            ))}
          </div>
        </details>

        <footer style={{ display: "flex", justifyContent: "space-between", gap: 12, flexWrap: "wrap", padding: "12px 18px", borderRadius: 14, background: "#0e1520", border: "1px solid #1d2b3f", fontSize: 12, color: "#8da2b8" }}>
          <span>Rdzeń: / (Start), /przetargi, /mapa</span>
          <span>Środowisko: Railway ({isDemo ? "DEMO_MODE" : "LIVE"})</span>
        </footer>
      </div>
    </main>
  );
}
