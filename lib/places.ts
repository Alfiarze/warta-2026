/** Zakład: punkt odniesienia dla odległości. */
export const PLANT = "Trębaczew";

/** Miasta startowe: [nazwa, szer., dł.]. Kolejne dodaje się w aplikacji. */
export const PLACES_SEED: [string, number, number][] = [
  ["Trębaczew", 51.08, 18.82], ["Działoszyn", 51.12, 18.87], ["Pajęczno", 51.15, 18.99], ["Wieluń", 51.22, 18.57],
  ["Radomsko", 51.07, 19.45], ["Bełchatów", 51.37, 19.37], ["Częstochowa", 50.81, 19.12], ["Sieradz", 51.6, 18.73],
  ["Zduńska Wola", 51.6, 18.94], ["Wieruszów", 51.29, 18.15], ["Kluczbork", 50.97, 18.22], ["Olesno", 50.88, 18.42],
  ["Lubliniec", 50.67, 18.68], ["Piotrków Trybunalski", 51.41, 19.7], ["Tomaszów Mazowiecki", 51.53, 20.01],
  ["Łódź", 51.76, 19.46], ["Kraków", 50.06, 19.94], ["Katowice", 50.26, 19.02], ["Gliwice", 50.29, 18.67],
  ["Sosnowiec", 50.29, 19.1], ["Dąbrowa Górnicza", 50.32, 19.19], ["Zawiercie", 50.49, 19.42], ["Rybnik", 50.1, 18.55],
  ["Bielsko-Biała", 49.82, 19.05], ["Opole", 50.67, 17.93], ["Nysa", 50.47, 17.33], ["Racibórz", 50.09, 18.22],
  ["Wrocław", 51.11, 17.03], ["Legnica", 51.21, 16.16], ["Wałbrzych", 50.77, 16.28], ["Jelenia Góra", 50.9, 15.73],
  ["Kalisz", 51.76, 18.09], ["Ostrów Wielkopolski", 51.65, 17.81], ["Leszno", 51.84, 16.57], ["Konin", 52.22, 18.25],
  ["Poznań", 52.41, 16.93], ["Gniezno", 52.53, 17.6], ["Piła", 53.15, 16.74], ["Zielona Góra", 51.94, 15.51],
  ["Gorzów Wielkopolski", 52.73, 15.24], ["Szczecin", 53.43, 14.55], ["Koszalin", 54.19, 16.17], ["Słupsk", 54.46, 17.03],
  ["Gdańsk", 54.35, 18.65], ["Gdynia", 54.52, 18.53], ["Elbląg", 54.16, 19.4], ["Olsztyn", 53.78, 20.49],
  ["Bydgoszcz", 53.12, 18.01], ["Toruń", 53.01, 18.6], ["Włocławek", 52.65, 19.07], ["Płock", 52.55, 19.7],
  ["Warszawa", 52.23, 21.01], ["Skierniewice", 51.95, 20.15], ["Radom", 51.4, 21.15], ["Siedlce", 52.17, 22.29],
  ["Ostrołęka", 53.08, 21.57], ["Łomża", 53.18, 22.06], ["Białystok", 53.13, 23.16], ["Suwałki", 54.1, 22.93],
  ["Lublin", 51.25, 22.57], ["Puławy", 51.42, 21.97], ["Chełm", 51.14, 23.47], ["Zamość", 50.72, 23.25],
  ["Kielce", 50.87, 20.63], ["Ostrowiec Świętokrzyski", 50.93, 21.39], ["Opoczno", 51.38, 20.28],
  ["Rzeszów", 50.04, 22.0], ["Stalowa Wola", 50.58, 22.05], ["Przemyśl", 49.78, 22.77], ["Krosno", 49.69, 21.77],
  ["Tarnów", 50.01, 20.99], ["Nowy Sącz", 49.62, 20.69],
];

/** Uproszczona granica Polski: [dł., szer.]. */
const BORDER: [number, number][] = [
  [14.22, 53.93], [14.8, 54.03], [15.57, 54.18], [16.4, 54.43], [16.85, 54.59], [17.55, 54.76], [18.33, 54.83],
  [18.55, 54.55], [18.7, 54.38], [19.45, 54.38], [19.63, 54.45], [20.4, 54.37], [21.5, 54.33], [22.79, 54.36],
  [23.1, 54.3], [23.5, 53.95], [23.8, 53.6], [23.9, 53.2], [23.93, 52.7], [23.2, 52.35], [23.65, 52.08],
  [23.55, 51.65], [23.7, 51.25], [24.1, 50.85], [23.98, 50.45], [23.6, 50.25], [22.95, 49.8], [22.7, 49.45],
  [22.88, 49.0], [22.1, 49.25], [21.7, 49.4], [21.2, 49.43], [20.9, 49.35], [20.7, 49.43], [20.4, 49.4],
  [20.1, 49.2], [19.8, 49.2], [19.53, 49.57], [19.0, 49.5], [18.85, 49.52], [18.6, 49.75], [18.55, 49.9],
  [18.32, 49.92], [18.0, 50.0], [17.85, 50.2], [17.6, 50.15], [17.58, 50.3], [17.4, 50.27], [16.95, 50.44],
  [16.85, 50.2], [16.65, 50.1], [16.4, 50.4], [16.24, 50.44], [16.2, 50.66], [16.0, 50.6], [15.5, 50.75],
  [15.3, 50.85], [14.82, 50.87], [14.98, 51.08], [14.73, 51.54], [14.72, 51.95], [14.6, 52.33], [14.65, 52.6],
  [14.15, 52.85], [14.4, 53.1], [14.4, 53.33], [14.27, 53.7], [14.22, 53.93],
];

export const MAP_W = 670;
export const MAP_H = 630;
const K = 100;
const COS = Math.cos((52 * Math.PI) / 180);

export function project(lat: number, lon: number): { x: number; y: number } {
  return { x: 20 + (lon - 14) * K * COS, y: 20 + (54.9 - lat) * K };
}

export const BORDER_PATH = BORDER.map(([lon, lat], i) => {
  const p = project(lat, lon);
  return `${i ? "L" : "M"}${p.x.toFixed(1)} ${p.y.toFixed(1)}`;
}).join(" ") + " Z";

/** Odległość w linii prostej, km. */
export function distanceKm(a: { lat: number; lon: number }, b: { lat: number; lon: number }): number {
  const r = (d: number) => (d * Math.PI) / 180;
  const dLat = r(b.lat - a.lat);
  const dLon = r(b.lon - a.lon);
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(r(a.lat)) * Math.cos(r(b.lat)) * Math.sin(dLon / 2) ** 2;
  return Math.round(2 * 6371 * Math.asin(Math.sqrt(h)));
}

/** Promień okręgu 50 km wokół zakładu w jednostkach mapy. */
export const KM50 = (50 / 111) * K;
