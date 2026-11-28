/**
 * Aktualni pracownicy: eksport z systemu kadrowo-płacowego → prognoza odejść na emeryturę.
 * Z eksportu bierzemy tylko pola potrzebne do prognozy (bez imion, nazwisk i płac).
 */
import { POSITIONS, TODAY, YEARS, type Position } from "./mock";

export type Sex = "K" | "M";
export type Contract = "nieokreślony" | "określony";

/** Jeden wiersz eksportu kadr. id = numer ewidencyjny: po nim łączymy kolejne eksporty i korekty. */
export type Employee = {
  id: string; title: string; dept: string; hired: string | null; contract: Contract;
  born: number; sex: Sex; early: boolean;
};

/** Ręczna korekta kadr, np. „chce pracować do 2031”. Przechodzi na kolejne eksporty po numerze ewidencyjnym. */
export type Override = { year: number; note: string; when: string };
export type StaffMeta = { file: string; date: string; rows: number };

/** Powszechny wiek emerytalny i wiek przy prawie do wcześniejszej emerytury (np. pomostowej). */
export const RETIRE_AGE: Record<Sex, number> = { K: 60, M: 65 };
export const EARLY_AGE: Record<Sex, number> = { K: 55, M: 60 };
export const retireAge = (e: Pick<Employee, "sex" | "early">) => (e.early ? EARLY_AGE : RETIRE_AGE)[e.sex];

export const NOW_YEAR = +TODAY.slice(0, 4);
export const PLAN_FROM = YEARS[0];
export const PLAN_TO = YEARS[YEARS.length - 1];

/** Porównywanie nazw stanowisk i nagłówków: małe litery, bez polskich znaków i interpunkcji. */
export const norm = (s: string) => s.toLowerCase().replace(/ł/g, "l").normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/[^a-z0-9]+/g, " ").trim();

export const seniority = (e: Employee) => (e.hired ? Math.max(0, Math.floor((Date.parse(TODAY) - Date.parse(e.hired)) / (365.25 * 864e5))) : null);
export const ageOf = (e: Employee) => NOW_YEAR - e.born;

/** Prognoza dla jednej osoby. pos: id stanowiska z planu, "" = poza planem, undefined = stanowisko do przypisania. */
export type Forecast = { e: Employee; pos: string | undefined; est: number; year: number; eligible: boolean; override?: Override };

export function forecast(staff: Employee[], overrides: Record<string, Override>, map: Record<string, string>): Forecast[] {
  return staff.map((e) => {
    const est = e.born + retireAge(e);
    const override = overrides[e.id];
    // Kto już ma wiek emerytalny i pracuje dalej, może odejść w każdej chwili: liczymy go w pierwszym roku planu.
    return { e, pos: map[norm(e.title)], est, year: override?.year ?? Math.max(est, PLAN_FROM), eligible: est <= NOW_YEAR, override };
  });
}

/** Liczba zwalnianych miejsc: stanowisko × rok (tylko stanowiska z planu, lata planu). */
export function outsOf(f: Forecast[]): Record<string, Record<number, number>> {
  const out: Record<string, Record<number, number>> = {};
  for (const x of f) {
    if (!x.pos || x.year > PLAN_TO) continue;
    const row = (out[x.pos] ??= {});
    row[x.year] = (row[x.year] ?? 0) + 1;
  }
  return out;
}

export const withOuts = (outs: Record<string, Record<number, number>>): Position[] => POSITIONS.map((p) => ({ ...p, out: outs[p.id] ?? {} }));

/* ---------- dane startowe: eksport z końca III kwartału 2026 ---------- */

/** Nazwy stanowisk z systemu kadrowego → stanowiska planu. "" = stanowisko spoza planu (nie inżynierskie). */
const ALIASES: Record<string, string> = {
  "Starszy automatyk UR": "aur", "Elektryk UR": "eur", "Starszy mechanik UR": "mur", "Technolog procesu wypalania": "tp",
  "Specjalista ds. kontroli jakości": "lab", "Inżynier górnik": "kam",
  "Laborant": "", "Księgowa": "", "Specjalista ds. kadr": "", "Operator ładowarki": "", "Magazynier": "", "Dyspozytor wysyłki": "", "Kierownik zmiany": "",
};
export const MAP0: Record<string, string> = Object.fromEntries([
  ...POSITIONS.map((p) => [norm(p.name), p.id]),
  ...Object.entries(ALIASES).map(([t, id]) => [norm(t), id]),
]);

const VARIANT: Record<string, string[]> = {
  aur: ["Automatyk utrzymania ruchu", "Starszy automatyk UR"], eur: ["Elektryk UR", "Elektryk utrzymania ruchu"],
  mur: ["Mechanik utrzymania ruchu", "Starszy mechanik UR"], tp: ["Technolog pieca", "Technolog procesu wypalania"],
  lab: ["Specjalista ds. kontroli jakości", "Specjalista ds. jakości"], kam: ["Inżynier górnik"],
};
const pad = (n: number) => String(n).padStart(2, "0");

function seed(): { staff: Employee[]; overrides: Record<string, Override> } {
  const staff: Employee[] = [];
  const overrides: Record<string, Override> = {};
  let n = 0;
  const add = (e: Omit<Employee, "id">) => { n++; const x = { ...e, id: String(1003 + n * 17) }; staff.push(x); return x; };

  // Odchodzący w latach planu: rok urodzenia tak, żeby wiek emerytalny wypadał w zwalnianym roku.
  for (const pos of POSITIONS) {
    for (const [y, c] of Object.entries(pos.out)) {
      for (let i = 0; i < c; i++) {
        const sex: Sex = (n % 4 === 1 && pos.dept !== "Kamieniołom") || pos.id === "lab" ? "K" : "M";
        const early = pos.id === "kam" || (pos.id === "cs" && n % 3 === 0);
        const born = +y - retireAge({ sex, early });
        const v = VARIANT[pos.id];
        const e = add({ title: v ? v[n % v.length] : pos.name, dept: pos.dept, born, sex, early, contract: "nieokreślony", hired: `${born + 23 + (n % 6)}-${pad(1 + (n * 5) % 12)}-01` });
        // Przykłady: korekta kadr, osoba już uprawniona, umowa terminowa.
        if (pos.id === "mur" && y === "2030") { e.born -= 2; overrides[e.id] = { year: 2030, note: "Chce pracować 2 lata dłużej, rozmowa z kierownikiem działu", when: "2026-10-14" }; }
        if (pos.id === "kam" && y === "2027") e.born -= 1;
        if (pos.id === "lab" && y === "2028") e.contract = "określony";
      }
    }
  }
  // Młodsi inżynierowie na tych samych stanowiskach (odejdą po 2034).
  POSITIONS.forEach((pos, k) => {
    for (const born of [1976 + k, 1984 + (k % 5), 1993 - (k % 4)]) {
      add({ title: pos.name, dept: pos.dept, born, sex: born % 3 === 0 ? "K" : "M", early: false, contract: born > 1990 && k % 2 ? "określony" : "nieokreślony", hired: `${born + 25}-${pad(1 + (born % 12))}-01` });
    }
  });
  // Stanowiska spoza planu (widać je na liście, nie zasilają planu sukcesji).
  ([["Laborant", "Laboratorium", 1966, "K", false], ["Laborant", "Laboratorium", 1990, "K", false], ["Księgowa", "Finanse", 1968, "K", false],
    ["Specjalista ds. kadr", "Kadry", 1979, "K", false], ["Operator ładowarki", "Kamieniołom", 1963, "M", false], ["Operator ładowarki", "Kamieniołom", 1971, "M", true],
    ["Magazynier", "Logistyka", 1965, "M", false], ["Dyspozytor wysyłki", "Logistyka", 1987, "M", false], ["Kierownik zmiany", "Produkcja", 1969, "M", false],
  ] as [string, string, number, Sex, boolean][]).forEach(([title, dept, born, sex, early], k) =>
    add({ title, dept, born, sex, early, contract: k === 1 ? "określony" : "nieokreślony", hired: `${born + 22 + k}-${pad(3 + k)}-01` }));
  return { staff, overrides };
}

const S0 = seed();
export const STAFF0 = S0.staff;
export const OVERRIDES0 = S0.overrides;
export const META0: StaffMeta = { file: "eksport_kadry_2026-09-30.xlsx", date: "2026-09-30", rows: STAFF0.length };

/** Przykładowy kolejny eksport (koniec IV kwartału): nowa osoba, jedno odejście z firmy, poprawiony rok urodzenia. */
export function sampleExport(staff: Employee[]): Employee[] {
  const rows = staff.map((e) => ({ ...e }));
  const leaver = rows.findIndex((e) => MAP0[norm(e.title)] === "mur" && e.born + retireAge(e) === 2033);
  if (leaver >= 0) rows.splice(leaver, 1);
  const fix = rows.find((e) => MAP0[norm(e.title)] === "eur" && e.born + retireAge(e) === 2034);
  if (fix) fix.born -= 2;
  rows.push({ id: "1990", title: "Inżynier ds. optymalizacji przemiału", dept: "Produkcja", born: 1968, sex: "M", early: false, contract: "nieokreślony", hired: "2026-12-01" });
  rows.push({ id: "1991", title: "Automatyk utrzymania ruchu", dept: "Utrzymanie ruchu", born: 1999, sex: "M", early: false, contract: "określony", hired: "2026-11-15" });
  return rows;
}

/** Eksport aktualnych danych do CSV (ten sam układ, który przyjmuje import: może służyć jako wzór). */
export function toCsv(staff: Employee[]): string {
  const head = ["Nr ewidencyjny", "Stanowisko", "Dział", "Data zatrudnienia", "Rodzaj umowy", "Rok urodzenia", "Płeć", "Wcześniejsza emerytura"];
  const q = (v: string) => (/[;"\n]/.test(v) ? `"${v.replace(/"/g, '""')}"` : v);
  const lines = staff.map((e) => [e.id, e.title, e.dept, e.hired ?? "", e.contract === "określony" ? "na czas określony" : "na czas nieokreślony", String(e.born), e.sex, e.early ? "tak" : "nie"].map(q).join(";"));
  return "﻿" + [head.join(";"), ...lines].join("\r\n");
}
