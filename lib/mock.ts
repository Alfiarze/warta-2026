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
};

/** Stanowiska inżynierskie i przewidywane zwolnienia miejsc (bez nazwisk pracowników). */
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
};

/** slot = `${positionId}-${rok}`; jeden następca na jedno zwalniane miejsce. */
export const PEOPLE: Person[] = [
  { id: "bartosz", name: "Bartosz Lewandowski", home: "Radomsko", km: 42, school: "AGH", field: "Automatyka", year: "V rok", grad: 2027, step: "stypendium", slot: "cs-2027",
    last: "Podpisał umowę stypendialną", lastWhen: "miesiąc temu", score: 5, hire: true,
    history: [["paź 2026", "Umowa stypendialna, 1 500 zł/mies., 2 lata pracy"], ["wrz 2026", "Ocena opiekuna 5/5, „zatrudniłbym: tak”"], ["lip 2026", "Płatna praktyka, centralna sterownia"], ["kwi 2026", "Konkurs projektowy AGH, wskazany przez prowadzącego"]] },
  { id: "julia", name: "Julia Wójcik", home: "Pajęczno", km: 14, school: "AGH", field: "Inżynieria materiałowa", year: "IV rok", grad: 2027, step: "stypendium", slot: "lab-2028",
    last: "Temat pracy: dodatki mineralne do klinkieru", lastWhen: "2 tyg. temu", score: 4, hire: true,
    history: [["lis 2026", "Temat pracy inżynierskiej na danych z laboratorium"], ["paź 2026", "Umowa stypendialna"], ["sie 2026", "Płatna praktyka w laboratorium, ocena 4/5"]] },
  { id: "weronika", name: "Weronika Kaczmarek", home: "Wieluń", km: 24, school: "PŁ", field: "Automatyka i robotyka", year: "IV rok", grad: 2027, step: "praktyka", slot: "prz-2029",
    last: "Ocena opiekuna 5/5, „zatrudniłbym: tak”", lastWhen: "2 mies. temu", score: 5, hire: true,
    history: [["wrz 2026", "Ocena opiekuna 5/5"], ["lip 2026", "Płatna praktyka, przemiał"], ["kwi 2026", "Konkurs projektowy PŁ, 2. miejsce"]] },
  { id: "pawel", name: "Paweł Grabowski", home: "Sieradz", km: 55, school: "AGH", field: "Górnictwo i geologia", year: "V rok", grad: 2027, step: "projekt", slot: "kam-2027",
    last: "Praca dyplomowa o złożu Warty", lastWhen: "miesiąc temu",
    history: [["paź 2026", "Temat pracy: eksploatacja złoża wapienia"], ["maj 2026", "Wskazany przez promotora"]] },
  { id: "dawid", name: "Dawid Krawczyk", home: "Łódź", km: 95, school: "PŁ", field: "Elektrotechnika", year: "III rok", grad: 2028, step: "praktyka", slot: "eur-2029",
    last: "Ocena opiekuna 4/5", lastWhen: "4 mies. temu", score: 4, hire: true,
    history: [["sie 2026", "Płatna praktyka, rozdzielnie SN, nocleg w Działoszynie"]] },
  { id: "zuzanna", name: "Zuzanna Dąbrowska", home: "Trębaczew", km: 1, school: "PŁ", field: "Inżynieria chemiczna", year: "II rok", grad: 2029, step: "projekt", slot: "tp-2030",
    last: "Zgłosiła się do konkursu projektowego", lastWhen: "tydzień temu",
    history: [["lis 2026", "Konkurs projektowy PŁ: zużycie paliwa w piecu"], ["paź 2026", "Święta w domu 2025, zapis kodem QR"]] },
  { id: "michal", name: "Michał Zieliński", home: "Wieluń", km: 24, school: "PŁ", field: "Zarządzanie i inżynieria produkcji", year: "II rok", grad: 2029, step: "praktyka", slot: "prz-2032",
    last: "Cisza od praktyki", lastWhen: "3 mies. temu", score: 4,
    history: [["sie 2026", "Płatna praktyka, planowanie produkcji, ocena 4/5"], ["kwi 2026", "Konkurs projektowy PŁ"]] },
  { id: "kacper", name: "Kacper Nowak", home: "Działoszyn", km: 6, school: "PŁ", field: "Automatyka i robotyka", year: "III rok", grad: 2028, step: "projekt",
    last: "1. miejsce w konkursie PŁ, wskazany przez prowadzącą", lastWhen: "3 dni temu",
    history: [["lis 2026", "Konkurs projektowy PŁ: sterowanie młynem cementu, 1. miejsce"], ["gru 2025", "Święta w domu, zapis kodem QR"]] },
  { id: "igor", name: "Igor Mazur", home: "Działoszyn", km: 5, school: "AGH", field: "Inżynieria materiałowa", year: "III rok", grad: 2028, step: "pula",
    last: "Napisał sam: pyta o praktykę w laboratorium", lastWhen: "wczoraj",
    history: [["lis 2026", "Wiadomość: praktyka w laboratorium latem 2027?"], ["gru 2025", "Święta w domu"]] },
  { id: "ola", name: "Ola Piotrowska", home: "Pajęczno", km: 14, school: "PCz", field: "Mechatronika", year: "II rok", grad: 2029, step: "pula",
    last: "Zapis kodem QR na targach PCz", lastWhen: "2 tyg. temu", history: [["lis 2026", "Targi PCz, zapis kodem QR"]] },
  { id: "hania", name: "Hanna Wiśniewska", home: "Wieluń", km: 24, school: "PŁ", field: "Automatyka i robotyka", year: "I rok", grad: 2030, step: "pula",
    last: "Autokar do domu na Wszystkich Świętych", lastWhen: "4 tyg. temu", history: [["paź 2026", "Autokar Łódź → Wieluń"], ["cze 2026", "Lekcja w centralnej sterowni (klasa mat-fiz)"]] },
  { id: "natalia", name: "Natalia Kamińska", home: "Częstochowa", km: 40, school: "PCz", field: "Mechanika i budowa maszyn", year: "I rok", grad: 2030, step: "pula",
    last: "Zapis kodem QR na targach PCz", lastWhen: "5 mies. temu", history: [["cze 2026", "Targi PCz"]] },
  { id: "szymon", name: "Szymon Wróbel", home: "Radomsko", km: 42, school: "PCz", field: "Energetyka", year: "I rok", grad: 2030, step: "pula",
    last: "Zapis kodem QR", lastWhen: "4 mies. temu", history: [["lip 2026", "Targi PCz"]] },
  { id: "jakub", name: "Jakub Duda", home: "Kraków", km: 190, school: "AGH", field: "Automatyka", year: "II rok", grad: 2029, step: "pula",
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

export type Slot = { id: string; pos: Position; year: number; idx: number; person?: Person };

/** Wszystkie zwalniane miejsca: stanowisko × rok × kolejne odejście. */
export function slots(people: Person[] = PEOPLE): Slot[] {
  const out: Slot[] = [];
  for (const pos of POSITIONS) {
    for (const y of YEARS) {
      for (let i = 0; i < (pos.out[y] ?? 0); i++) {
        const id = `${pos.id}-${y}${i ? `-${i + 1}` : ""}`;
        out.push({ id, pos, year: y, idx: i, person: people.find((p) => p.slot === id) });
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
export const CITIES: Record<string, { lat: number; lon: number }> = {
  "Trębaczew": { lat: 51.03, lon: 18.88 }, "Działoszyn": { lat: 51.12, lon: 18.86 }, "Pajęczno": { lat: 51.14, lon: 19.0 },
  "Wieluń": { lat: 51.22, lon: 18.57 }, "Sieradz": { lat: 51.6, lon: 18.73 }, "Radomsko": { lat: 51.07, lon: 19.45 },
  "Bełchatów": { lat: 51.37, lon: 19.36 }, "Częstochowa": { lat: 50.81, lon: 19.12 }, "Łódź": { lat: 51.76, lon: 19.46 },
  "Kraków": { lat: 50.06, lon: 19.94 }, "Katowice": { lat: 50.26, lon: 19.02 },
};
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
export type Task = { id: string; person: string; pos: string; slot?: string; due: string; kind: string; why: string; action: string; channel: "SMS" | "E-mail"; message: string };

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
  ["Konkursy projektowe na uczelniach", "3 uczelnie × 8 000 zł (nagrody i zlecenie dla prowadzącego)", 24000],
  ["Noclegi dla przyjezdnych", "5 osób × 60 nocy × 80 zł", 24000],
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

/** Najbliższe okazje do spotkania (zamiast osobnego modułu wydarzeń). */
export const EVENTS: { id: string; when: string; city: string; title: string; season: "rok" | "dom"; for: string }[] = [
  { id: "e1", when: "19 gru", city: "Łódź", title: "Autokar do domu na święta: Łódź → Wieluń → Działoszyn", season: "dom", for: "studenci PŁ z regionu" },
  { id: "e2", when: "23 gru", city: "Wieluń", title: "Święta w domu: spotkanie studentów z okolicy", season: "dom", for: "wszyscy do 50 km" },
  { id: "e3", when: "15 sty", city: "Wieluń", title: "Lekcja w centralnej sterowni dla klas mat-fiz", season: "dom", for: "maturzyści" },
  { id: "e4", when: "4 mar", city: "Łódź", title: "Start konkursu projektowego PŁ", season: "rok", for: "Automatyka, ZIP, Elektrotechnika" },
  { id: "e5", when: "12 mar", city: "Częstochowa", title: "Targi PCz i prelekcja o przenośnikach", season: "rok", for: "Mechanika, Mechatronika, Energetyka" },
  { id: "e6", when: "8 kwi", city: "Kraków", title: "Prelekcja na AGH: jak działa piec cementowy", season: "rok", for: "Inżynieria materiałowa, Górnictwo" },
];
