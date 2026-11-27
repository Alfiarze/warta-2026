export const LEVELS = [
  { n: 1, step: "Poziom 1", name: "Kontakt", rule: "Zostawił kontakt na targach, w liceum lub sam napisał." },
  { n: 2, step: "Poziom 2", name: "Zna zakład", rule: "Był na dniu otwartym lub zwiedzał zakład." },
  { n: 3, step: "Poziom 3", name: "Praktykant", rule: "Odbył praktykę i ma ocenę opiekuna." },
  { n: 4, step: "Poziom 4", name: "Projekt lub praca", rule: "Robi projekt z uczelni albo pracę na temat z Warty." },
  { n: 5, step: "Poziom 5", name: "Stypendysta", rule: "Ma umowę stypendialną z zobowiązaniem do pracy." },
  { n: 6, step: "Cel", name: "Etat w Warcie", rule: "Rok wdrożenia i egzamin wewnętrzny." },
] as const;

export const levelName = (n: number) => LEVELS[Math.min(Math.max(n, 1), 6) - 1].name;

export const SIGNAL_TYPES: Record<string, { label: string; title: string; color: string }> = {
  targi: { label: "Targi", title: "Rozmowa na targach", color: "#175EA4" },
  wizyta: { label: "Dzień otwarty", title: "Dzień otwarty w zakładzie", color: "#82C63F" },
  praktyka: { label: "Praktyka", title: "Praktyka w Warcie", color: "#0F3F76" },
  projekt: { label: "Projekt z uczelni", title: "Projekt zaliczeniowy z Warty", color: "#0F3F76" },
  temat: { label: "Temat pracy", title: "Temat pracy inżynierskiej", color: "#0F3F76" },
  ocena: { label: "Ocena opiekuna", title: "Ocena opiekuna", color: "#3f7a12" },
  kontakt: { label: "Kontakt od studenta", title: "Student odezwał się sam", color: "#3f7a12" },
  szkola: { label: "Spotkanie w szkole", title: "Spotkanie w szkole średniej", color: "#04243E" },
  poziom: { label: "Zmiana poziomu", title: "Zmiana poziomu", color: "#82C63F" },
  krok: { label: "Wykonany krok", title: "Wykonany krok", color: "#82C63F" },
};

export const USER_SIGNAL_TYPES = ["targi", "wizyta", "praktyka", "projekt", "temat", "ocena", "kontakt", "szkola"];

export const EVENT_TYPES: Record<string, { label: string; color: string; on: string; tint: string; ink: string }> = {
  zaklad: { label: "W zakładzie", color: "#82C63F", on: "#101828", tint: "#EAF5DE", ink: "#2e5a0c" },
  uczelnia: { label: "Na uczelni", color: "#175EA4", on: "#ffffff", tint: "#ECF2F8", ink: "#0F3F76" },
  region: { label: "W regionie", color: "#a85a0c", on: "#ffffff", tint: "#f8ead9", ink: "#7a4300" },
  szkola: { label: "Szkoły średnie", color: "#04243E", on: "#ffffff", tint: "#E8EAED", ink: "#04243E" },
};

/** Miejsca na mapie poglądowej (współrzędne w układzie 640×720). */
export const PLACES: Record<string, { x: number; y: number; dist: string }> = {
  "Trębaczew": { x: 236, y: 308, dist: "Cementownia Warta" },
  "Działoszyn": { x: 250, y: 322, dist: "6 km od zakładu" },
  "Pajęczno": { x: 270, y: 350, dist: "14 km od zakładu" },
  "Wieluń": { x: 144, y: 277, dist: "24 km od zakładu" },
  "Radomsko": { x: 390, y: 328, dist: "42 km od zakładu" },
  "Bełchatów": { x: 365, y: 226, dist: "45 km od zakładu" },
  "Częstochowa": { x: 298, y: 416, dist: "40 km od zakładu" },
  "Sieradz": { x: 188, y: 148, dist: "55 km od zakładu" },
  "Łódź": { x: 393, y: 94, dist: "95 km od zakładu" },
  "Katowice": { x: 270, y: 602, dist: "120 km od zakładu" },
  "Kraków": { x: 527, y: 670, dist: "190 km od zakładu" },
};

export const UNI_TASK_STATUSES = ["Szkic", "Wysłane", "Zaplanowane", "W realizacji", "Ocenione"];

export const SCHOLAR_STAGES = ["", "Rozmowa umówiona", "Projekt umowy", "Umowa podpisana"];

/** Szacowane odejścia na emeryturę (poglądowo, do podmiany na dane kadr). */
export const RETIREMENTS: [number, number][] = [
  [2027, 30], [2028, 32], [2029, 38], [2030, 48], [2031, 60], [2032, 58], [2033, 50],
];

export const MONTHS_SHORT = ["STY", "LUT", "MAR", "KWI", "MAJ", "CZE", "LIP", "SIE", "WRZ", "PAŹ", "LIS", "GRU"];
export const MONTHS_GEN = ["stycznia", "lutego", "marca", "kwietnia", "maja", "czerwca", "lipca", "sierpnia", "września", "października", "listopada", "grudnia"];
export const MONTHS_NOM = ["styczeń", "luty", "marzec", "kwiecień", "maj", "czerwiec", "lipiec", "sierpień", "wrzesień", "październik", "listopad", "grudzień"];
