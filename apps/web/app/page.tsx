const modules = [
  ["Signal", "Wykrywanie i monitorowanie inwestycji"],
  ["Predict", "Prognozy zapotrzebowania na energię"],
  ["Timeline", "Etapy życia inwestycji"],
  ["Map", "Analiza na mapie"],
  ["Finder", "Wyszukiwanie lokalizacji"],
  ["Score", "Ocena lokalizacji"],
  ["Opportunity", "Szanse biznesowe"],
  ["AI", "Wsparcie analityczne"],
  ["Report", "Raporty"],
  ["Guardian", "Monitoring i alerty"],
];

export default function Home() {
  return (
    <main>
      <h1>GRID ATLAS</h1>
      <p>Analiza energetyki, infrastruktury i inwestycji. Pierwszy rynek: Polska.</p>
      <p className="status">Wersja robocza. Moduły są planowane, nie ma jeszcze danych.</p>
      <ul>
        {modules.map(([name, text]) => (
          <li key={name}>
            <strong>GRID {name.toUpperCase()}</strong>
            <span>{text}</span>
          </li>
        ))}
      </ul>
    </main>
  );
}