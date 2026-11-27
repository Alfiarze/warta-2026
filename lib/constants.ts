/**
 * Program „Powrót do Warty”: sześć etapów od pierwszego kontaktu do etatu.
 * Każdy etap to jedna konkretna oferta Warty, która przenosi studenta dalej.
 */
export const STAGES = [
  {
    n: 1, name: "Kontakt", when: "liceum · I rok",
    how: "Zapis przez kod QR: targi, szkoła, prelekcja",
    offer: "Darmowy autokar na dzień otwarty",
    hr: "Zaproś na dzień otwarty",
    student: "Przyjedź na dzień otwarty. Autokar z Łodzi i Krakowa jest bezpłatny.",
  },
  {
    n: 2, name: "Zna zakład", when: "I–II rok",
    how: "Był na dniu otwartym",
    offer: "Płatna praktyka wakacyjna z noclegiem",
    hr: "Zaproponuj płatną praktykę na lato",
    student: "Zgłoś się na płatną praktykę wakacyjną. Nocleg w okolicy zapewniamy.",
  },
  {
    n: 3, name: "Praktykant", when: "II–III rok",
    how: "Praktyka i ocena opiekuna",
    offer: "Temat projektu lub pracy na danych z zakładu",
    hr: "Zaproponuj temat pracy z zakładu",
    student: "Weź temat projektu lub pracy dyplomowej na prawdziwych danych z zakładu.",
  },
  {
    n: 4, name: "Projekt lub praca", when: "III–IV rok",
    how: "Koordynator uczelni wskazał go w zadaniu z Warty",
    offer: "Stypendium z gwarancją etatu",
    hr: "Umów rozmowę o stypendium",
    student: "Złóż wniosek o stypendium. W zamian masz gwarancję etatu po obronie.",
  },
  {
    n: 5, name: "Stypendysta", when: "IV–V rok",
    how: "Umowa stypendialna podpisana",
    offer: "Etat po obronie i rok wdrożenia z opiekunem",
    hr: "Zaplanuj start etatu i opiekuna wdrożenia",
    student: "Po obronie zaczynasz pracę i rok wdrożenia z opiekunem.",
  },
  {
    n: 6, name: "Etat", when: "po dyplomie",
    how: "Rok wdrożenia i egzamin wewnętrzny",
    offer: "",
    hr: "",
    student: "Witamy w zespole Cementowni Warta.",
  },
] as const;

export const stageName = (n: number) => STAGES[Math.min(Math.max(n, 1), 6) - 1].name;

/** Kolory etapów: jedna barwa od jasnej do ciemnej, etat na zielono (sprawdzone walidatorem palety). */
export const STAGE_COLORS = ["#8cb3e6", "#5b8fd4", "#3a6fb8", "#1d4f8f", "#0b2f59", "#3f7a12"];

/** Szansa, że osoba z danego etapu dojdzie do etatu (założenie do kalibracji na danych z programu). */
export const STAGE_P = [0.06, 0.12, 0.3, 0.5, 0.9, 1];

/** Miejsce zamieszkania: kto mieszka bliżej, ten częściej zostaje na dłużej. */
export function stay(km: number | null) {
  if (km == null) return { f: 0.6, label: "brak danych", tone: "" };
  if (km <= 20) return { f: 1, label: "z okolicy", tone: "ok" };
  if (km <= 50) return { f: 0.8, label: "do 50 km", tone: "info" };
  return { f: 0.5, label: "spoza regionu", tone: "" };
}

/** Szacowane odejścia na emeryturę (poglądowo, do podmiany na dane kadr). */
export const RETIREMENTS: [number, number][] = [
  [2027, 30], [2028, 32], [2029, 38], [2030, 48], [2031, 60], [2032, 58], [2033, 50], [2034, 42], [2035, 36], [2036, 32],
];
/** Domyślny udział odejść ze stanowisk, które wymagają inżyniera. */
export const ENG_SHARE = 25;

/** Kim jest dziś ktoś, kto skończy studia w danym roku (inżynier ok. 4 lata po maturze). */
export function cohortToday(year: number, academicYear: number): string {
  const d = year - academicYear;
  if (d <= 1) return "dziś IV–V rok";
  if (d === 2) return "dziś III rok";
  if (d === 3) return "dziś II rok";
  if (d === 4) return "dziś I rok";
  if (d === 5) return "dziś maturzyści";
  if (d === 6) return "dziś przedostatnia klasa";
  return "dziś młodsze klasy";
}

/** Rok nauki w formularzu zapisu → ile lat do dyplomu. */
export const STUDY_YEARS: [string, string, number][] = [
  ["Liceum lub technikum, młodsza klasa", "młodsza klasa", 7],
  ["Liceum lub technikum, przedostatnia klasa", "przedostatnia klasa", 6],
  ["Maturzysta", "maturzysta", 5],
  ["I rok studiów", "I rok", 4],
  ["II rok studiów", "II rok", 3],
  ["III rok studiów", "III rok", 2],
  ["IV rok studiów", "IV rok", 1],
  ["V rok (magisterka)", "V rok", 1],
];

export const SIGNAL_TYPES: Record<string, { label: string; title: string }> = {
  zapis: { label: "Zapis przez kod QR", title: "Zapisał się przez kod QR" },
  targi: { label: "Targi lub prelekcja", title: "Rozmowa na targach" },
  szkola: { label: "Spotkanie w szkole", title: "Spotkanie w szkole średniej" },
  wizyta: { label: "Dzień otwarty", title: "Dzień otwarty w zakładzie" },
  region: { label: "Spotkanie w regionie", title: "Spotkanie studentów z okolicy" },
  praktyka: { label: "Praktyka", title: "Praktyka w Warcie" },
  ocena: { label: "Ocena opiekuna", title: "Ocena opiekuna" },
  projekt: { label: "Projekt lub praca", title: "Projekt lub praca na temat z Warty" },
  stypendium: { label: "Stypendium", title: "Umowa stypendialna podpisana" },
  kontakt: { label: "Student napisał sam", title: "Student odezwał się sam" },
  krok: { label: "Działanie kadr", title: "Działanie kadr" },
  notatka: { label: "Notatka", title: "Notatka" },
  poziom: { label: "Zmiana etapu", title: "Zmiana etapu" },
};

/** Co kadry mogą zapisać ręcznie w profilu. */
export const USER_SIGNAL_TYPES = ["notatka", "kontakt", "targi", "wizyta", "praktyka", "projekt", "krok"];

/** Rodzaje wydarzeń. Każde przenosi obecnych na określony etap. */
export const EVENT_TYPES: Record<string, { label: string; color: string; on: string; tint: string; ink: string; level: number; signal: string; present: string }> = {
  szkola: { label: "Szkoła średnia", color: "#04243E", on: "#fff", tint: "#E8EAED", ink: "#04243E", level: 1, signal: "szkola", present: "Obecny" },
  uczelnia: { label: "Na uczelni", color: "#175EA4", on: "#fff", tint: "#ECF2F8", ink: "#0F3F76", level: 1, signal: "targi", present: "Obecny" },
  region: { label: "W regionie", color: "#a85a0c", on: "#fff", tint: "#f8ead9", ink: "#7a4300", level: 1, signal: "region", present: "Obecny" },
  zaklad: { label: "Dzień otwarty", color: "#82C63F", on: "#101828", tint: "#EAF5DE", ink: "#2e5a0c", level: 2, signal: "wizyta", present: "Obecny" },
  praktyka: { label: "Praktyki", color: "#3f7a12", on: "#fff", tint: "#EAF5DE", ink: "#2e5a0c", level: 3, signal: "praktyka", present: "Ukończył" },
  projekt: { label: "Zadanie z uczelnią", color: "#0b2f59", on: "#fff", tint: "#ECF2F8", ink: "#0b2f59", level: 4, signal: "projekt", present: "Wskazany" },
};

/** Miejsca na mapie poglądowej (współrzędne w układzie 640×720) i odległość od zakładu. */
export const PLACES: Record<string, { x: number; y: number; km: number }> = {
  "Trębaczew": { x: 236, y: 308, km: 1 },
  "Działoszyn": { x: 250, y: 322, km: 6 },
  "Pajęczno": { x: 270, y: 350, km: 14 },
  "Wieluń": { x: 144, y: 277, km: 24 },
  "Częstochowa": { x: 298, y: 416, km: 40 },
  "Radomsko": { x: 390, y: 328, km: 42 },
  "Bełchatów": { x: 365, y: 226, km: 45 },
  "Sieradz": { x: 188, y: 148, km: 55 },
  "Łódź": { x: 393, y: 94, km: 95 },
  "Katowice": { x: 270, y: 602, km: 120 },
  "Kraków": { x: 527, y: 670, km: 190 },
};

/** Miejscowości w formularzu zapisu: lista z mapy oraz dwie opcje ogólne. */
export const HOME_OTHER: Record<string, number> = { "Inna miejscowość do 50 km": 30, "Inna, dalej niż 50 km": 100 };

export const MONTHS_SHORT = ["STY", "LUT", "MAR", "KWI", "MAJ", "CZE", "LIP", "SIE", "WRZ", "PAŹ", "LIS", "GRU"];
export const MONTHS_GEN = ["stycznia", "lutego", "marca", "kwietnia", "maja", "czerwca", "lipca", "sierpnia", "września", "października", "listopada", "grudnia"];
export const MONTHS_NOM = ["styczeń", "luty", "marzec", "kwiecień", "maj", "czerwiec", "lipiec", "sierpień", "wrzesień", "październik", "listopad", "grudzień"];
