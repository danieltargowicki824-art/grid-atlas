export const dynamic = "force-dynamic";

export default function PsePage() {
  return (
    <main style={{ minHeight: "100vh", background: "radial-gradient(circle at 15% 0%, #132238 0%, #090d14 55%, #070a10 100%)", color: "#e6edf3", fontFamily: "system-ui, -apple-system, sans-serif", padding: 24 }}>
      <div style={{ maxWidth: 1200, margin: "0 auto", display: "grid", gap: 18 }}>
        <header style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 12, flexWrap: "wrap", padding: "14px 20px", borderRadius: 16, background: "#101722", border: "1px solid #223349" }}>
          <div style={{ fontWeight: 800, fontSize: 19, letterSpacing: "0.05em" }}>GRID ATLAS — PSE</div>
          <nav style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
            <a href="/" style={{ padding: "7px 12px", borderRadius: 8, color: "#9fb0c3", textDecoration: "none", fontSize: 13 }}>Start</a>
            <a href="/przetargi" style={{ padding: "7px 12px", borderRadius: 8, color: "#9fb0c3", textDecoration: "none", fontSize: 13 }}>Przetargi</a>
            <a href="/mapa" style={{ padding: "7px 12px", borderRadius: 8, color: "#9fb0c3", textDecoration: "none", fontSize: 13 }}>Mapa</a>
            <a href="/pse" style={{ padding: "7px 12px", borderRadius: 8, background: "#1b2d42", color: "#fff", textDecoration: "none", fontSize: 13, fontWeight: 600 }}>PSE</a>
          </nav>
        </header>

        <section style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(240px, 1fr))", gap: 14 }}>
          <div style={{ padding: 20, borderRadius: 14, background: "#101722", border: "1px solid #203044" }}>
            <div style={{ fontSize: 12, color: "#8da2b8" }}>Agregacja PSE</div>
            <div style={{ fontSize: 22, fontWeight: 700, color: "#34d399", marginTop: 6 }}>GOTOWA (DEMO)</div>
          </div>
          <div style={{ padding: 20, borderRadius: 14, background: "#101722", border: "1px solid #203044" }}>
            <div style={{ fontSize: 12, color: "#8da2b8" }}>Dopasowanie lokalizacji</div>
            <div style={{ fontSize: 22, fontWeight: 700, color: "#38bdf8", marginTop: 6 }}>guessLocation</div>
          </div>
          <div style={{ padding: 20, borderRadius: 14, background: "#101722", border: "1px solid #203044" }}>
            <div style={{ fontSize: 12, color: "#8da2b8" }}>Zmienne środowiskowe</div>
            <div style={{ fontSize: 22, fontWeight: 700, color: "#fbbf24", marginTop: 6 }}>Zweryfikowane</div>
          </div>
        </section>

        <section style={{ padding: 20, borderRadius: 14, background: "#101722", border: "1px solid #203044", display: "grid", gap: 8 }}>
          <div style={{ fontSize: 14, fontWeight: 700 }}>Zakres pakietu testowego</div>
          <div style={{ fontSize: 13, color: "#9fb0c3", lineHeight: 1.5 }}>
            Testy obejmują widok /pse w incognito oraz na LTE/5G, koszyki BESS_OZE i HV_GRID na /mapa oraz wyszukiwanie na /przetargi. Pozostałe 8 modułów pozostaje w roadmapie do decyzji po pierwszych testach.
          </div>
        </section>
      </div>
    </main>
  );
}
