// Przybliżone współrzędne ŚRODKA miasta (nie miejsca inwestycji). Tylko miasta, które znamy na pewno.
export const CITY_COORDS: Record<string, [number, number]> = {
  Warszawa: [52.2297, 21.0122],
  Kraków: [50.0647, 19.945],
  Łódź: [51.7592, 19.456],
  Wrocław: [51.1079, 17.0385],
  Poznań: [52.4064, 16.9252],
  Gdańsk: [54.352, 18.6466],
  Szczecin: [53.4285, 14.5528],
  Bydgoszcz: [53.1235, 18.0084],
  Lublin: [51.2465, 22.5684],
  Białystok: [53.1325, 23.1688],
  Katowice: [50.2649, 19.0238],
  Gliwice: [50.2945, 18.6714],
  Kielce: [50.8661, 20.6286],
  Olsztyn: [53.7784, 20.4801],
  Rzeszów: [50.0412, 21.9991],
  Opole: [50.6751, 17.9213],
  Toruń: [53.0138, 18.5984],
  Elbląg: [54.1522, 19.4088],
  Zabrze: [50.3249, 18.7857],
  Radlin: [50.0447, 18.471],
  Łomża: [53.1781, 22.059],
  Pabianice: [51.6644, 19.3547],
  Radomsko: [51.067, 19.445],
  Sosnowiec: [50.2863, 19.1041],
  "Siemianowice Śląskie": [50.3269, 19.0292],
  Świebodzice: [50.859, 16.32],
  Świdnica: [50.8433, 16.4883],
  Koniecpol: [50.775, 19.683],
  Ryki: [51.624, 21.933],
  Kleczew: [52.36, 18.197],
  Zakroczym: [52.429, 20.603],
};

export function coordsFor(municipality: string): [number, number] | undefined {
  return CITY_COORDS[municipality];
}