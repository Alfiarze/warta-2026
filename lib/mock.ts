/**
 * Dane przykładowe prototypu „Zmiana Warty”.
 * Szkielet: bez bazy i logowania, wszystko poglądowe.
 */

export type Step = "pula" | "projekt" | "praktyka" | "stypendium" | "etat";

export const STEPS: { id: Step; name: string; short: string; color: string }[] = [
  { id: "pula", name: "Pula kontaktów", short: "Kontakt", color: "#9dbbe6" },
  { id: "projekt", name: "Zadanie projektowe", short: "Projekt", color: "#5b8fd4" },
  { id: "praktyka", name: "Płatna praktyka", short: "Praktyka", color: "#3a6fb8" },
  { id: "stypendium", name: "Stypendium z umową", short: "Stypendium", color: "#1d4f8f" },
  { id: "etat", name: "Etat i wdrożenie", short: "Etat", color: "#3f7a12" },
];
export const stepOf = (s: Step) => STEPS.find((x) => x.id === s)!;
/** Kolor tekstu na tle etapu: jasne tła dostają ciemny tekst. */
export const onStep = (s: Step) => (s === "pula" || s === "projekt" ? "#04243e" : "#fff");

export const YEARS = [2027, 2028, 2029, 2030, 2031, 2032, 2033, 2034];
export const NOW_ACADEMIC = 2026;

/** Kim jest dziś rocznik, który kończy studia w danym roku. */
export function cohort(year: number): string {
  const d = year - NOW_ACADEMIC;
  if (d <= 1) return "dziś IV–V rok";
  if (d === 2) return "dziś III rok";
  if (d === 3) return "dziś II rok";
  if (d === 4) return "dziś I rok";
  if (d === 5) return "dziś maturzyści";
  return "dziś liceum";
}

export type Position = {
  id: string; name: string; dept: string; fields: string[]; critical?: boolean;
  master: { name: string; years: number; role: string; confirmed: boolean } | null;
  out: Record<number, number>;
  /** Zmiany w zespole: miejsca, których nie zastępujemy (cut), nowe miejsca (add), stanowisko dodane w planie (isNew). */
  cut?: Record<number, number>; add?: Record<number, number>; isNew?: boolean;
};

/**
 * Stanowiska inżynierskie. `out` to zwalniane miejsca w eksporcie startowym; w aplikacji liczba miejsc
 * pochodzi z widoku „Aktualni pracownicy” (prognoza z eksportu kadr, `useStore().positions`).
 */
export const POSITIONS: Position[] = [
  { id: "cs", name: "Operator centralnej sterowni", dept: "Produkcja", fields: ["Automatyka", "Energetyka"], critical: true,
    master: { name: "Jan", years: 31, role: "prowadzi piec od 1995", confirmed: true }, out: { 2027: 1, 2029: 1, 2030: 1, 2031: 2, 2033: 1 } },
  { id: "aur", name: "Automatyk utrzymania ruchu", dept: "Utrzymanie ruchu", fields: ["Automatyka", "Mechatronika"],
    master: { name: "Andrzej", years: 28, role: "sterowniki i napędy młynów", confirmed: true }, out: { 2028: 1, 2030: 1, 2031: 1, 2032: 1 } },
  { id: "eur", name: "Elektryk utrzymania ruchu", dept: "Utrzymanie ruchu", fields: ["Elektrotechnika", "Energetyka"],
    master: { name: "Zbigniew", years: 33, role: "rozdzielnie i silniki SN", confirmed: false }, out: { 2027: 1, 2029: 1, 2031: 1, 2032: 1, 2034: 1 } },
  { id: "mur", name: "Mechanik utrzymania ruchu", dept: "Utrzymanie ruchu", fields: ["Mechanika", "Mechatronika"],
    master: { name: "Krzysztof", years: 29, role: "przenośniki i młyny", confirmed: true }, out: { 2028: 1, 2029: 1, 2030: 1, 2032: 1, 2033: 1 } },
  { id: "tp", name: "Technolog pieca", dept: "Produkcja", fields: ["Inżynieria materiałowa", "Inżynieria chemiczna"], critical: true,
    master: { name: "Ryszard", years: 35, role: "proces wypalania klinkieru", confirmed: true }, out: { 2030: 1, 2031: 1, 2033: 1 } },
  { id: "lab", name: "Specjalista ds. jakości", dept: "Laboratorium", fields: ["Inżynieria materiałowa", "Inżynieria chemiczna"],
    master: { name: "Elżbieta", years: 27, role: "laboratorium kontroli jakości", confirmed: false }, out: { 2028: 1, 2031: 1, 2034: 1 } },
  { id: "prz", name: "Inżynier procesu przemiału", dept: "Produkcja", fields: ["Zarządzanie i inżynieria produkcji", "Automatyka"],
    master: null, out: { 2029: 1, 2032: 1, 2034: 1 } },
  { id: "kam", name: "Inżynier górnik, kamieniołom", dept: "Kamieniołom", fields: ["Górnictwo"],
    master: { name: "Tadeusz", years: 30, role: "eksploatacja złoża wapienia", confirmed: true }, out: { 2027: 1, 2030: 1, 2033: 1 } },
];

export const DEPTS = ["Produkcja", "Utrzymanie ruchu", "Laboratorium", "Kamieniołom"];

export type Person = {
  id: string; name: string; home: string; km: number; school: string; field: string; year: string; grad: number;
  step: Step; slot?: string; last: string; lastWhen: string; score?: number; hire?: boolean; note?: string;
  history: [string, string][]; email?: string; notes?: string[];
  /** Koło naukowe, uprawnienia, deklaracja przeprowadzki: dane do kryteriów dopasowania. */
  club?: string; certs?: string[]; relocate?: boolean;
};

/** slot = `${positionId}-${rok}`; jeden następca na jedno zwalniane miejsce. */
export const PEOPLE: Person[] = [
  { id: "bartosz", certs: ["SEP G1", "SEP E1"], notes: ["Chce zostać w regionie, rodzina w Radomsku"],  name: "Bartosz Lewandowski", home: "Radomsko", km: 42, school: "AGH", field: "Automatyka", year: "V rok", grad: 2027, step: "stypendium", slot: "cs-2027",
    last: "Podpisał umowę stypendialną", lastWhen: "miesiąc temu", score: 5, hire: true,
    history: [["paź 2026", "Umowa stypendialna, 1 500 zł/mies., 2 lata pracy"], ["wrz 2026", "Ocena opiekuna 5/5, „zatrudniłbym: tak”"], ["lip 2026", "Płatna praktyka, centralna sterownia"], ["kwi 2026", "Konkurs projektowy AGH, wskazany przez prowadzącego"]] },
  { id: "julia", club: "Koło naukowe materiałów budowlanych AGH",  name: "Julia Wójcik", home: "Pajęczno", km: 14, school: "AGH", field: "Inżynieria materiałowa", year: "IV rok", grad: 2027, step: "stypendium", slot: "lab-2028",
    last: "Temat pracy: dodatki mineralne do klinkieru", lastWhen: "2 tyg. temu", score: 4, hire: true,
    history: [["lis 2026", "Temat pracy inżynierskiej na danych z laboratorium"], ["paź 2026", "Umowa stypendialna"], ["sie 2026", "Płatna praktyka w laboratorium, ocena 4/5"]] },
  { id: "weronika", certs: ["SEP G1"],  name: "Weronika Kaczmarek", home: "Wieluń", km: 24, school: "PŁ", field: "Automatyka i robotyka", year: "IV rok", grad: 2027, step: "praktyka", slot: "prz-2029",
    last: "Ocena opiekuna 5/5, „zatrudniłbym: tak”", lastWhen: "2 mies. temu", score: 5, hire: true,
    history: [["wrz 2026", "Ocena opiekuna 5/5"], ["lip 2026", "Płatna praktyka, przemiał"], ["kwi 2026", "Konkurs projektowy PŁ, 2. miejsce"]] },
  { id: "pawel", club: "Koło górnicze AGH",  name: "Paweł Grabowski", home: "Sieradz", km: 55, school: "AGH", field: "Górnictwo i geologia", year: "V rok", grad: 2027, step: "projekt", slot: "kam-2027",
    last: "Praca dyplomowa o złożu Warty", lastWhen: "miesiąc temu",
    history: [["paź 2026", "Temat pracy: eksploatacja złoża wapienia"], ["maj 2026", "Wskazany przez promotora"]] },
  { id: "dawid", certs: ["SEP G1"], relocate: true,  name: "Dawid Krawczyk", home: "Łódź", km: 95, school: "PŁ", field: "Elektrotechnika", year: "III rok", grad: 2028, step: "praktyka", slot: "eur-2029",
    last: "Ocena opiekuna 4/5", lastWhen: "4 mies. temu", score: 4, hire: true,
    history: [["sie 2026", "Płatna praktyka, rozdzielnie SN, nocleg w Działoszynie"]] },
  { id: "zuzanna", name: "Zuzanna Dąbrowska", home: "Trębaczew", km: 1, school: "PŁ", field: "Inżynieria chemiczna", year: "II rok", grad: 2029, step: "projekt", slot: "tp-2030",
    last: "Zgłosiła się do konkursu projektowego", lastWhen: "tydzień temu",
    history: [["lis 2026", "Konkurs projektowy PŁ: zużycie paliwa w piecu"], ["paź 2026", "Święta w domu 2025, zapis kodem QR"]] },
  { id: "michal", name: "Michał Zieliński", home: "Wieluń", km: 24, school: "PŁ", field: "Zarządzanie i inżynieria produkcji", year: "II rok", grad: 2029, step: "praktyka", slot: "prz-2032",
    last: "Cisza od praktyki", lastWhen: "3 mies. temu", score: 4,
    history: [["sie 2026", "Płatna praktyka, planowanie produkcji, ocena 4/5"], ["kwi 2026", "Konkurs projektowy PŁ"]] },
  { id: "kacper", club: "Koło naukowe automatyki przemysłowej PŁ", notes: ["Chce wrócić do Działoszyna po studiach"],  name: "Kacper Nowak", home: "Działoszyn", km: 6, school: "PŁ", field: "Automatyka i robotyka", year: "III rok", grad: 2028, step: "projekt",
    last: "1. miejsce w konkursie PŁ, wskazany przez prowadzącą", lastWhen: "3 dni temu",
    history: [["lis 2026", "Konkurs projektowy PŁ: sterowanie młynem cementu, 1. miejsce"], ["gru 2025", "Święta w domu, zapis kodem QR"]] },
  { id: "igor", club: "Koło ceramiki i materiałów budowlanych AGH",  name: "Igor Mazur", home: "Działoszyn", km: 5, school: "AGH", field: "Inżynieria materiałowa", year: "III rok", grad: 2028, step: "pula",
    last: "Napisał sam: pyta o praktykę w laboratorium", lastWhen: "wczoraj",
    history: [["lis 2026", "Wiadomość: praktyka w laboratorium latem 2027?"], ["gru 2025", "Święta w domu"]] },
  { id: "ola", name: "Ola Piotrowska", home: "Pajęczno", km: 14, school: "PCz", field: "Mechatronika", year: "II rok", grad: 2029, step: "pula",
    last: "Zapis kodem QR na targach PCz", lastWhen: "2 tyg. temu", history: [["lis 2026", "Targi PCz, zapis kodem QR"]] },
  { id: "hania", notes: ["Chce pracować w regionie po studiach"],  name: "Hanna Wiśniewska", home: "Wieluń", km: 24, school: "PŁ", field: "Automatyka i robotyka", year: "I rok", grad: 2030, step: "pula",
    last: "Autokar do domu na Wszystkich Świętych", lastWhen: "4 tyg. temu", history: [["paź 2026", "Autokar Łódź → Wieluń"], ["cze 2026", "Lekcja w centralnej sterowni (klasa mat-fiz)"]] },
  { id: "natalia", club: "Koło robotyki PCz",  name: "Natalia Kamińska", home: "Częstochowa", km: 40, school: "PCz", field: "Mechanika i budowa maszyn", year: "I rok", grad: 2030, step: "pula",
    last: "Zapis kodem QR na targach PCz", lastWhen: "5 mies. temu", history: [["cze 2026", "Targi PCz"]] },
  { id: "szymon", club: "Koło energetyki PCz",  name: "Szymon Wróbel", home: "Radomsko", km: 42, school: "PCz", field: "Energetyka", year: "I rok", grad: 2030, step: "pula",
    last: "Zapis kodem QR", lastWhen: "4 mies. temu", history: [["lip 2026", "Targi PCz"]] },
  { id: "jakub", notes: ["Szuka pracy w Krakowie albo za granicą"],  name: "Jakub Duda", home: "Kraków", km: 190, school: "AGH", field: "Automatyka", year: "II rok", grad: 2029, step: "pula",
    last: "Zapis kodem QR na targach AGH", lastWhen: "6 mies. temu", history: [["maj 2026", "Targi AGH"]] },
  { id: "tomek", name: "Tomasz Lis", home: "Wieluń", km: 24, school: "PŁ", field: "Elektrotechnika", year: "I rok", grad: 2030, step: "pula",
    last: "Święta w domu, zapis kodem QR", lastWhen: "11 mies. temu", history: [["gru 2025", "Święta w domu"]] },
  { id: "oskar", name: "Oskar Bąk", home: "Sieradz", km: 55, school: "PŁ", field: "Automatyka i robotyka", year: "I rok", grad: 2030, step: "pula",
    last: "Zapis kodem QR na targach PŁ", lastWhen: "miesiąc temu", history: [["paź 2026", "Targi PŁ"]] },
  { id: "julka", name: "Julia Kos", home: "Wieluń", km: 24, school: "PŁ", field: "Mechatronika", year: "II rok", grad: 2029, step: "pula",
    last: "Święta w domu, zapis kodem QR", lastWhen: "11 mies. temu", history: [["gru 2025", "Święta w domu"]] },
  { id: "lena", name: "Lena Kowal", home: "Radomsko", km: 42, school: "PCz", field: "Elektrotechnika", year: "II rok", grad: 2029, step: "pula",
    last: "Zapis kodem QR na targach PCz", lastWhen: "2 mies. temu", history: [["wrz 2026", "Targi PCz"]] },
  { id: "adam", name: "Adam Nowicki", home: "Częstochowa", km: 40, school: "PCz", field: "Automatyka", year: "I rok", grad: 2030, step: "pula",
    last: "Zapis kodem QR na targach PCz", lastWhen: "2 mies. temu", history: [["wrz 2026", "Targi PCz"]] },
  { id: "piotr", name: "Piotr Mazur", home: "Pajęczno", km: 14, school: "AGH", field: "Inżynieria materiałowa", year: "I rok", grad: 2030, step: "pula",
    last: "Autokar do domu na Wszystkich Świętych", lastWhen: "4 tyg. temu", history: [["paź 2026", "Autokar Kraków → Pajęczno"]] },
  { id: "ewa", name: "Ewa Król", home: "Bełchatów", km: 45, school: "AGH", field: "Górnictwo i geologia", year: "II rok", grad: 2029, step: "pula",
    last: "Zapis kodem QR na targach AGH", lastWhen: "6 mies. temu", history: [["maj 2026", "Targi AGH"]] },
  { id: "marek", name: "Marek Wójcik", home: "Wieluń", km: 24, school: "Liceum", field: "Klasa mat-fiz (Automatyka)", year: "maturzysta", grad: 2031, step: "pula",
    last: "Lekcja w centralnej sterowni", lastWhen: "miesiąc temu", history: [["paź 2026", "Lekcja w centralnej sterowni dla klasy mat-fiz"]] },
];

export const personOf = (id: string) => PEOPLE.find((p) => p.id === id);

export function stay(km: number) {
  if (km <= 20) return { label: "z okolicy", tone: "ok" as const };
  if (km <= 50) return { label: "do 50 km", tone: "info" as const };
  return { label: "spoza regionu", tone: "muted" as const };
}

/** kind: "nowe" = nowe miejsce z planu zmian (rekrutacja), inaczej zastępstwo po odejściu. */
export type Slot = { id: string; pos: Position; year: number; idx: number; person?: Person; kind?: "nowe" };

/** Wszystkie zwalniane miejsca: stanowisko × rok × kolejne odejście. */
export function slots(people: Person[] = PEOPLE, positions: Position[] = POSITIONS): Slot[] {
  const out: Slot[] = [];
  for (const pos of positions) {
    for (const y of YEARS) {
      for (let i = 0; i < (pos.out[y] ?? 0); i++) {
        const id = `${pos.id}-${y}${i ? `-${i + 1}` : ""}`;
        out.push({ id, pos, year: y, idx: i, person: people.find((p) => p.slot === id) });
      }
      for (let i = 0; i < (pos.add?.[y] ?? 0); i++) {
        const id = `${pos.id}-${y}-n${i + 1}`;
        out.push({ id, pos, year: y, idx: (pos.out[y] ?? 0) + i, person: people.find((p) => p.slot === id), kind: "nowe" });
      }
    }
  }
  return out;
}

/** Kandydaci z regionu pasujący do zwalnianego miejsca: kierunek, rok dyplomu, odległość. */
/** Czy osoba pasuje do stanowiska kierunkiem (stanowiska wymagają konkretnych kierunków inżynierskich). */
export const fits = (p: Person, pos: Position) => pos.fields.some((f) => p.field.includes(f));

export function candidatesFor(slot: Slot, taken: Set<string>, people: Person[] = PEOPLE, limit = 3): Person[] {
  return people.filter((p) => !p.slot && !taken.has(p.id) && p.grad <= slot.year && fits(p, slot.pos))
    .sort((a, b) => a.km - b.km || STEPS.findIndex((s) => s.id === b.step) - STEPS.findIndex((s) => s.id === a.step))
    .slice(0, limit);
}

/** Kandydaci na stanowisko: nieprzypisani, pasujący kierunkiem, z dyplomem przed ostatnim zwalnianym miejscem. */
export function benchFor(pos: Position, people: Person[] = PEOPLE): Person[] {
  const last = Math.max(...Object.keys(pos.out).map(Number));
  return people.filter((p) => !p.slot && fits(p, pos) && p.grad <= last);
}

/**
 * Ostatni dzwonek: następca musi zacząć praktykę ok. 3 lata przed zwolnieniem miejsca
 * (praktyka → stypendium i dyplom → rok wdrożenia z mistrzem, zanim mistrz odejdzie).
 */
export const LEAD_YEARS = 3;
export const lastCall = (year: number) => year - LEAD_YEARS;
export const SEASON_NOW = 2027; // najbliższe lato praktyk

/* ---------- Miejsca: współrzędne do mapy „Gdzie szukać” ---------- */

export const PLANT = { name: "Trębaczew", lat: 51.03, lon: 18.88 };
/** Miasta na mapie (z wersji Janusza): region, miasta akademickie i reszta Polski. */
const CITY_LIST: [string, number, number][] = [
  ["Trębaczew", 51.03, 18.88], ["Działoszyn", 51.12, 18.86], ["Pajęczno", 51.14, 19.0], ["Wieluń", 51.22, 18.57],
  ["Radomsko", 51.07, 19.45], ["Bełchatów", 51.37, 19.36], ["Częstochowa", 50.81, 19.12], ["Sieradz", 51.6, 18.73],
  ["Zduńska Wola", 51.6, 18.94], ["Wieruszów", 51.29, 18.15], ["Kluczbork", 50.97, 18.22], ["Lubliniec", 50.67, 18.68],
  ["Piotrków Trybunalski", 51.41, 19.7], ["Łódź", 51.76, 19.46], ["Kraków", 50.06, 19.94], ["Katowice", 50.26, 19.02],
  ["Gliwice", 50.29, 18.67], ["Opole", 50.67, 17.93], ["Wrocław", 51.11, 17.03], ["Kalisz", 51.76, 18.09],
  ["Poznań", 52.41, 16.93], ["Warszawa", 52.23, 21.01], ["Kielce", 50.87, 20.63], ["Rzeszów", 50.04, 22.0],
  ["Lublin", 51.25, 22.57], ["Gdańsk", 54.35, 18.65], ["Bydgoszcz", 53.12, 18.01], ["Szczecin", 53.43, 14.55], ["Białystok", 53.13, 23.16],
];
export const CITIES: Record<string, { lat: number; lon: number }> = Object.fromEntries(CITY_LIST.map(([n, lat, lon]) => [n, { lat, lon }]));
export const UNIS: Record<string, { name: string; city: string; lead: string; contest: string; when: string; status: string }> = {
  "PŁ": { name: "Politechnika Łódzka", city: "Łódź", lead: "dr inż. Marta Lis", contest: "Sterowanie młynem cementu", when: "zima 2026/27", status: "Konkurs trwa" },
  "AGH": { name: "AGH w Krakowie", city: "Kraków", lead: "dr hab. inż. Piotr Sowa", contest: "Dodatki mineralne do klinkieru", when: "lato 2027", status: "Umowa podpisana" },
  "PCz": { name: "Politechnika Częstochowska", city: "Częstochowa", lead: "dr inż. Ewa Mróz", contest: "Przeglądy przenośników taśmowych", when: "lato 2027", status: "Do uzgodnienia" },
  "Liceum": { name: "Szkoły średnie w regionie", city: "Wieluń", lead: "dyrekcje szkół", contest: "Lekcja w centralnej sterowni", when: "co semestr", status: "Klasy mat-fiz" },
};

/** Odległość w linii prostej (km). */
export function kmBetween(a: { lat: number; lon: number }, b: { lat: number; lon: number }) {
  const R = 6371, r = Math.PI / 180;
  const d = Math.sin(((b.lat - a.lat) * r) / 2) ** 2 + Math.cos(a.lat * r) * Math.cos(b.lat * r) * Math.sin(((b.lon - a.lon) * r) / 2) ** 2;
  return Math.round(2 * R * Math.asin(Math.sqrt(d)));
}

/* ---------- Ten tydzień ---------- */

/** Sprawa do załatwienia, zawsze przypięta do stanowiska (i zwykle do zwalnianego miejsca). */
export type Task = {
  id: string; person: string; pos: string; slot?: string; due: string; kind: string; why: string; action: string; channel: "SMS" | "E-mail"; message: string;
  /** Szkic od agenta AI: pending = pisze, error = został szablon. `check` to uwagi do sprawdzenia przed wysłaniem. */
  ai?: "pending" | "error"; check?: string[];
};

export const TASKS: Task[] = [
  { id: "t1", person: "kacper", pos: "aur", slot: "aur-2030", due: "do 15.12", kind: "Wskazany przez uczelnię", why: "1. miejsce w konkursie PŁ „Sterowanie młynem cementu”. Pasuje do miejsca: automatyk UR, 2030.",
    action: "Oferta płatnej praktyki", channel: "E-mail",
    message: "Cześć Kacper! Dr inż. Marta Lis poleciła Cię po konkursie. Mamy dla Ciebie płatną praktykę w utrzymaniu ruchu: 1.07–31.08.2027, 5 200 zł brutto/mies. Praktyka zalicza 3 z 12 miesięcy wdrożenia. Uczy Andrzej, 28 lat przy sterownikach młynów. Potwierdzisz do 15 grudnia? Dominika, kadry Warty" },
  { id: "t2", person: "igor", pos: "lab", slot: "lab-2031", due: "w tym tygodniu", kind: "Napisał sam", why: "Pyta o praktykę w laboratorium. Mieszka 5 km od zakładu.",
    action: "Odpowiedź z terminem", channel: "SMS",
    message: "Cześć Igor, tu Dominika z Warty. Tak, mamy praktykę w laboratorium latem 2027 (5 200 zł brutto/mies.). Zapraszam na krótką rozmowę 19.12 przy okazji przyjazdu na święta. Pasuje 10:00?" },
  { id: "t3", person: "weronika", pos: "prz", slot: "prz-2029", due: "styczeń", kind: "Gotowa na stypendium", why: "Ocena opiekuna 5/5, „zatrudniłbym: tak”. Dyplom 2027, miejsce: inżynier procesu przemiału.",
    action: "Rozmowa o stypendium", channel: "E-mail",
    message: "Dzień dobry Weroniko, po Twojej praktyce opiekun napisał „zatrudniłbym”. Proponujemy stypendium 1 500 zł/mies. na ostatni rok i etat po obronie (umowa na 2 lata pracy, zwrot proporcjonalny, bez odsetek). Umówimy się na rozmowę w styczniu?" },
  { id: "t4", person: "michal", pos: "prz", slot: "prz-2032", due: "przed 23.12", kind: "Stygnie", why: "Cisza od 3 miesięcy po dobrej praktyce. Wraca na święta do Wielunia.",
    action: "Zaproszenie na Święta w domu", channel: "SMS",
    message: "Cześć Michał! 23.12 o 18:00 w Wieluniu robimy „Święta w domu”: pizza, turniej i inżynierowie z okolicy, którzy wrócili. 19.12 jedzie też nasz autokar z Łodzi do Wielunia. Wpadniesz?" },
  { id: "t5", person: "", pos: "eur", due: "do 20.12", kind: "Mistrzowie na lato", why: "2 z 7 doświadczonych inżynierów nie potwierdziło jeszcze roli mistrza na praktyki 2027.",
    action: "Przypomnienie dla mistrzów", channel: "E-mail",
    message: "Panie Zbigniewie, Pani Elżbieto, przypominamy o roli mistrza na praktyki 2027: 4 tygodnie z praktykantem, dodatek 300 zł/mies. przez cały rok. Prosimy o potwierdzenie do 20 grudnia." },
];

/* ---------- Program, koszty, KPI ---------- */

export const COSTS: [string, string, number][] = [
  ["Płatne praktyki wakacyjne", "10 osób × 2 mies. × 6 000 zł (z ZUS)", 120000],
  ["Stypendia", "4 osoby × 1 500 zł × 10 mies.", 60000],
  ["Dodatek dla mistrzów", "8 osób × 300 zł × 12 mies.", 28800],
  ["Konkursy projektowe na uczelniach", "3 uczelnie × 8 000 zł (5 000 zł nagrody, 3 000 zł zlecenie dla koordynatora)", 24000],
  ["Noclegi dla przyjezdnych", "5 osób × 60 nocy × 80 zł", 24000],
  ["Dopłata do przeprowadzki", "1 osoba spoza regionu × 6 000 zł", 6000],
  ["Autokary", "dzień otwarty i powroty na święta, 4 kursy", 14000],
  ["Święta w domu", "spotkanie w Wieluniu, raz w roku", 10000],
  ["Uprawnienia SEP i kursy", "10 osób × 600 zł", 6000],
  ["Utrzymanie narzędzia", "hosting i poprawki", 15000],
];
export const COST_TOTAL = COSTS.reduce((a, c) => a + c[2], 0);
export const BAD_HIRE = 150000;

export const KPI: [string, string, string, string][] = [
  ["Zgłoszenia w konkursach projektowych", "40", "120", "150"],
  ["Płatni praktykanci", "8", "12", "15"],
  ["Stypendyści", "2", "4", "5"],
  ["Następcy przypisani do zwalnianych miejsc", "6", "14", "24"],
  ["Inżynierowie zatrudnieni z programu / rok", "0–1", "3", "4"],
  ["Egzamin wewnętrzny zdany za 1. razem", "–", "85%", "90%"],
  ["Następcy mieszkający do 50 km", "70%", "75%", "80%"],
];

export const PILOT: [string, string, string][] = [
  ["Styczeń 2027", "Umowa ramowa z PŁ", "Regulamin mistrzów uzgodniony ze związkami"],
  ["Marzec", "Konkurs projektowy", "Dane z młyna cementu, prowadząca ocenia"],
  ["Maj", "Wskazanie najlepszych", "Uczelnia wskazuje 10 osób, kadry wysyłają oferty"],
  ["Lipiec–sierpień", "Płatne praktyki", "Mistrz i młody opiekun, nocleg dla przyjezdnych"],
  ["Wrzesień", "Ocena i stypendia", "3 pytania do opiekuna, umowy z najlepszymi"],
  ["Grudzień", "Święta w domu", "Autokar i spotkanie w Wieluniu, kolejny rocznik"],
];

/* ---------- Student ---------- */

export const OFFERS = [
  { id: "o1", tag: "Najważniejsze", title: "Płatna praktyka wakacyjna", when: "1 lipca – 31 sierpnia 2027", money: "5 200 zł brutto / mies.",
    points: ["Zalicza 3 z 12 miesięcy rocznego wdrożenia", "Nocleg w Działoszynie dla przyjezdnych", "Prawdziwe zadanie w utrzymaniu ruchu"] },
  { id: "o2", tag: "Za darmo", title: "Autokar do domu na święta", when: "19 grudnia, 15:00", money: "0 zł",
    points: ["Łódź (kampus PŁ) → Wieluń → Działoszyn", "Krótki przystanek w zakładzie"] },
  { id: "o3", tag: "W Wieluniu", title: "Święta w domu", when: "23 grudnia, 18:00", money: "pizza i turniej",
    points: ["Inżynierowie 25–30 lat, którzy wrócili", "Bez prelekcji i roll-upów"] },
  { id: "o4", tag: "Po praktyce", title: "Uprawnienia SEP G1", when: "jesień 2027", money: "kurs i egzamin opłacamy",
    points: ["Przydadzą się w każdej pracy"] },
  { id: "o5", tag: "Ostatni rok studiów", title: "Stypendium z gwarancją etatu", when: "od października 2027", money: "1 500 zł / mies.",
    points: ["Umowa na 2 lata pracy po obronie", "Zwrot proporcjonalny, bez odsetek", "Możesz zrobić magisterkę, umowa poczeka"] },
];

export const CONTEST = {
  title: "Sterowanie młynem cementu: analiza danych z czujników", uni: "Politechnika Łódzka", lead: "dr inż. Marta Lis",
  teams: [
    ["Kacper Nowak", "model predykcji obciążenia młyna, błąd 3,1%"],
    ["Weronika Kaczmarek", "regulator PID z adaptacją, test na danych z 2025"],
    ["Michał Zieliński", "harmonogram przeglądów na podstawie drgań"],
    ["Anna Wrona", "dashboard zużycia energii"],
    ["Piotr Szewczyk", "analiza przestojów"],
    ["Kamila Sowa", "wykrywanie anomalii temperatury łożysk"],
    ["Hubert Lis", "symulacja obiegu materiału"],
    ["Marta Kur", "raport jakości przemiału"],
  ] as [string, string][],
};

/** W stanie ustalonym: 10 praktykantów → 4 stypendia → ok. 3,5 etatu rocznie. */
export const HIRES_PER_YEAR = 4 * 0.75 + 6 * 0.08; // 3,48 (to samo założenie co w symulatorze)
export const COST_PER_HIRE = COST_TOTAL / HIRES_PER_YEAR;

/* ---------- Wydarzenia (moduł z pierwszej wersji, uproszczony) ---------- */

export const TODAY = "2026-11-27";

export type EventType = "zaklad" | "uczelnia" | "konkurs" | "region" | "szkola" | "autokar" | "praktyki";
export const EVENT_TYPES: Record<EventType, { label: string; color: string; ink: string; season: "rok" | "dom"; effect: string }> = {
  zaklad: { label: "Dzień otwarty", color: "#82c63f", ink: "#0e1a26", season: "dom", effect: "obecność: zna zakład" },
  uczelnia: { label: "Na uczelni", color: "#1d4f8f", ink: "#fff", season: "rok", effect: "zapis kodem QR: kontakt" },
  konkurs: { label: "Konkurs projektowy", color: "#0b3556", ink: "#fff", season: "rok", effect: "wskazanie: krok „Projekt”" },
  region: { label: "W regionie", color: "#c2410c", ink: "#fff", season: "dom", effect: "obecność: kontakt odświeżony" },
  szkola: { label: "Szkoła średnia", color: "#5b8fd4", ink: "#0e1a26", season: "dom", effect: "zapis kodem QR: kontakt" },
  autokar: { label: "Autokar do domu", color: "#8a5a00", ink: "#fff", season: "dom", effect: "przejazd: kontakt odświeżony" },
  praktyki: { label: "Płatne praktyki", color: "#3f7a12", ink: "#fff", season: "dom", effect: "ukończenie: krok „Praktyka”" },
};

export type Guest = { person: string; status: "going" | "waiting" | "declined"; present?: boolean };
export type WEvent = { id: string; date: string; city: string; type: EventType; title: string; capacity?: number; gains: string[]; guests: Guest[]; attended?: number };

export const EVENTS0: WEvent[] = [
  { id: "p1", date: "2025-12-23", city: "Wieluń", type: "region", title: "Święta w domu 2025", attended: 18, gains: [], guests: [] },
  { id: "p2", date: "2026-05-14", city: "Kraków", type: "uczelnia", title: "Targi pracy AGH", attended: 9, gains: [], guests: [] },
  { id: "p3", date: "2026-06-13", city: "Trębaczew", type: "zaklad", title: "Dzień otwarty 2026", attended: 20, gains: [], guests: [] },
  { id: "p4", date: "2026-09-24", city: "Częstochowa", type: "uczelnia", title: "Targi PCz", attended: 11, gains: [], guests: [] },
  { id: "p5", date: "2026-10-08", city: "Łódź", type: "uczelnia", title: "Targi pracy PŁ", attended: 14, gains: [], guests: [] },
  { id: "p6", date: "2026-10-22", city: "Wieluń", type: "szkola", title: "Lekcja w centralnej sterowni (klasy mat-fiz)", attended: 24, gains: [], guests: [] },
  { id: "e1", date: "2026-12-19", city: "Łódź", type: "autokar", title: "Autokar do domu: Łódź → Wieluń → Działoszyn", capacity: 45,
    gains: ["Bezpłatny przejazd na święta", "Krótki przystanek w zakładzie"],
    guests: [{ person: "kacper", status: "going" }, { person: "hania", status: "going" }, { person: "oskar", status: "going" }, { person: "julka", status: "waiting" }] },
  { id: "e2", date: "2026-12-23", city: "Wieluń", type: "region", title: "Święta w domu: spotkanie studentów z okolicy", capacity: 40,
    gains: ["Pizza i turniej", "Inżynierowie 25–30 lat, którzy wrócili", "Rozmowa o praktykach 2027"],
    guests: [{ person: "kacper", status: "going" }, { person: "igor", status: "going" }, { person: "hania", status: "going" }, { person: "julka", status: "going" },
      { person: "marek", status: "going" }, { person: "michal", status: "waiting" }, { person: "tomek", status: "waiting" }, { person: "piotr", status: "waiting" }] },
  { id: "e3", date: "2027-01-15", city: "Sieradz", type: "szkola", title: "Lekcja w centralnej sterowni: liceum w Sieradzu", capacity: 30,
    gains: ["Zajęcia przy prawdziwym sterowniku", "Jakie kierunki prowadzą do pracy w Warcie"], guests: [] },
  { id: "e4", date: "2027-03-04", city: "Łódź", type: "konkurs", title: "Start konkursu projektowego PŁ: sterowanie młynem", capacity: 30,
    gains: ["Dane z czujników młyna", "Nagrody 3 000 / 2 000 / 1 000 zł", "Najlepsi: płatna praktyka"],
    guests: [{ person: "kacper", status: "going" }, { person: "zuzanna", status: "going" }, { person: "oskar", status: "waiting" }, { person: "hania", status: "waiting" }] },
  { id: "e5", date: "2027-03-12", city: "Częstochowa", type: "uczelnia", title: "Targi PCz i prelekcja o przenośnikach", capacity: 60,
    gains: ["Rozmowa z inżynierami UR", "Zapis kodem QR"], guests: [{ person: "ola", status: "going" }, { person: "adam", status: "waiting" }, { person: "lena", status: "waiting" }] },
  { id: "e6", date: "2027-04-08", city: "Kraków", type: "uczelnia", title: "Prelekcja na AGH: jak działa piec cementowy", capacity: 80,
    gains: ["Wykład technologa pieca", "Zapis na konkurs AGH"], guests: [{ person: "piotr", status: "waiting" }, { person: "ewa", status: "waiting" }, { person: "jakub", status: "declined" }] },
  { id: "e7", date: "2027-06-12", city: "Trębaczew", type: "zaklad", title: "Dzień otwarty: zobacz piec od środka", capacity: 40,
    gains: ["Zwiedzanie pieca i centralnej sterowni", "Autokar z Łodzi i Krakowa", "Rozmowy o praktykach"], guests: [{ person: "natalia", status: "waiting" }, { person: "szymon", status: "waiting" }] },
  { id: "e8", date: "2027-07-01", city: "Trębaczew", type: "praktyki", title: "Płatne praktyki wakacyjne 2027", capacity: 10,
    gains: ["5 200 zł brutto/mies.", "Nocleg dla przyjezdnych", "Mistrz i młody opiekun"], guests: [{ person: "michal", status: "going" }, { person: "dawid", status: "going" }] },
];

/** Najbliższe okazje (dla okienka „Gdzie szukać”). */
export const EVENTS = EVENTS0.filter((e) => e.date >= TODAY).map((e) => ({
  id: e.id, when: e.date, city: e.city, title: e.title, season: EVENT_TYPES[e.type].season, for: EVENT_TYPES[e.type].label,
}));

const MON = ["sty", "lut", "mar", "kwi", "maj", "cze", "lip", "sie", "wrz", "paź", "lis", "gru"];
/** „19 gru”, z rokiem gdy inny niż bieżący. */
export function shortDate(iso: string, withYear = false) {
  const [y, m, d] = iso.split("-").map(Number);
  return `${d} ${MON[m - 1]}${withYear || y !== 2026 ? ` ${y}` : ""}`;
}
export const MONTHS_NOM = ["styczeń", "luty", "marzec", "kwiecień", "maj", "czerwiec", "lipiec", "sierpień", "wrzesień", "październik", "listopad", "grudzień"];

/* ---------- Program praktyk Warty: miejsca publikuje zakład, studentów proponuje uczelnia ---------- */

export type Proposal = { person: string; uni: string; by: string; status: "proposed" | "confirmed" | "rejected"; note?: string };
export type Practice = { id: string; pos: string; title: string; when: string; places: number; mentor: string; pay: number; lodging: boolean; proposals: Proposal[] };

export const PRACTICES0: Practice[] = [
  { id: "pr1", pos: "aur", title: "Automatyka UR: sterowniki i napędy młynów", when: "1.07–31.08.2027", places: 2, mentor: "Andrzej", pay: 5200, lodging: true,
    proposals: [{ person: "kacper", uni: "PŁ", by: "dr inż. Marta Lis", status: "proposed", note: "1. miejsce w konkursie" }, { person: "ola", uni: "PCz", by: "dr inż. Ewa Mróz", status: "proposed" }] },
  { id: "pr2", pos: "cs", title: "Centralna sterownia: prowadzenie pieca", when: "1.07–31.08.2027", places: 2, mentor: "Jan", pay: 5200, lodging: true,
    proposals: [{ person: "hania", uni: "PŁ", by: "dr inż. Marta Lis", status: "proposed" }] },
  { id: "pr3", pos: "eur", title: "Elektryka UR: rozdzielnie SN", when: "1.07–31.07.2027", places: 1, mentor: "Zbigniew", pay: 5200, lodging: true,
    proposals: [{ person: "lena", uni: "PCz", by: "dr inż. Ewa Mróz", status: "proposed" }] },
  { id: "pr4", pos: "mur", title: "Mechanika UR: przenośniki i młyny", when: "1.08–31.08.2027", places: 2, mentor: "Krzysztof", pay: 5200, lodging: true, proposals: [] },
  { id: "pr5", pos: "lab", title: "Laboratorium kontroli jakości", when: "1.07–31.08.2027", places: 1, mentor: "Elżbieta", pay: 5200, lodging: false,
    proposals: [{ person: "igor", uni: "AGH", by: "dr hab. inż. Piotr Sowa", status: "proposed" }] },
  { id: "pr6", pos: "tp", title: "Technologia pieca: proces wypalania", when: "1.07–31.08.2027", places: 1, mentor: "Ryszard", pay: 5200, lodging: true,
    proposals: [{ person: "zuzanna", uni: "PŁ", by: "dr inż. Marta Lis", status: "confirmed" }] },
  { id: "pr7", pos: "prz", title: "Przemiał: planowanie i optymalizacja", when: "1.07–31.08.2027", places: 1, mentor: "do wskazania", pay: 5200, lodging: true,
    proposals: [{ person: "michal", uni: "PŁ", by: "dr inż. Marta Lis", status: "confirmed" }] },
];

/* ---------- Etapy programu (wspólny wskaźnik „2 z 4”) ---------- */

/** 0 = kontakt (pula), 1 projekt, 2 praktyka, 3 stypendium, 4 etat / gotowy do pracy. */
export const LEVEL: Record<Step, number> = { pula: 0, projekt: 1, praktyka: 2, stypendium: 3, etat: 4 };
export const STAGE4 = [
  { n: 1, step: "projekt" as Step, name: "Projekt", long: "Konkurs projektowy na uczelni" },
  { n: 2, step: "praktyka" as Step, name: "Praktyka", long: "Płatna praktyka w zakładzie" },
  { n: 3, step: "stypendium" as Step, name: "Stypendium", long: "Stypendium z umową" },
  { n: 4, step: "etat" as Step, name: "Etat", long: "Gotowy do pracy, etat i wdrożenie" },
];
/** Gotowy do pracy w danym roku: stypendysta z dyplomem najpóźniej w tym roku albo osoba z etatem. */
export const readyBy = (p: Person, year: number) => p.step === "etat" || (p.step === "stypendium" && p.grad <= year);

/** Ranking kandydatów do wolnego miejsca: etap, „zatrudniłbym”, odległość. Pierwszy to najlepsze dopasowanie. */
export function rankFor(slot: Slot, people: Person[]): Person[] {
  return people
    .filter((p) => !p.slot && p.grad <= slot.year && fits(p, slot.pos))
    .sort((a, b) => LEVEL[b.step] * 10 + (b.hire ? 5 : 0) - b.km / 20 - (LEVEL[a.step] * 10 + (a.hire ? 5 : 0) - a.km / 20));
}

/** Krótkie nazwy stanowisk do plakietek. */
export const POS_SHORT: Record<string, string> = {
  cs: "Operator sterowni", aur: "Automatyk UR", eur: "Elektryk UR", mur: "Mechanik UR", tp: "Technolog pieca", lab: "Spec. jakości", prz: "Inż. przemiału", kam: "Górnik",
};
