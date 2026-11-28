/* ---------- Zmiany w zespole: nie tylko zastępstwa ----------
 * Plan sukcesji zakłada, że każde zwalniane miejsce dostaje następcę. Zmiana w zespole to decyzja, że:
 *  - auto: miejsca nie zastępujemy, bo pracę przejmuje automatyzacja,
 *  - przejecie: obowiązki przejmuje inne stanowisko (miejsca nie zastępujemy),
 *  - redukcja: zespół maleje przez naturalne odejście, bez zwolnień,
 *  - nowe: rozwój zakładu wymaga nowych miejsc (rekrutacja na nowe stanowisko albo dodatkowe miejsca na istniejącym).
 * Propozycje daje asystent (reguły z danych planu) albo Claude; kadry przyjmują je albo dodają własne.
 * Przyjęte zmiany od razu przeliczają plan: tabelę, „Rok po roku”, liczby i kandydatów.
 */
import { YEARS, type Position } from "./mock";

export type ChangeKind = "auto" | "przejecie" | "redukcja" | "nowe";
export type NewPos = { id: string; name: string; dept: string; fields: string[] };
export type Change = {
  id: string; kind: ChangeKind; pos: string; year: number; count: number;
  /** przejecie: stanowisko, które przejmuje obowiązki */
  to?: string;
  /** nowe: stanowisko spoza obecnej listy */
  newPos?: NewPos;
  project?: string; title: string; why: string;
  /** koszt jednorazowy (np. automatyzacja), zł */
  capex?: number;
  by: "asystent" | "ai" | "kadry";
};
export type ChangeStatus = "proposed" | "accepted" | "rejected";

export const KIND: Record<ChangeKind, { name: string; verb: string; sign: "-" | "+" }> = {
  auto: { name: "Automatyzacja", verb: "nie zastępujemy, robi to automatyka", sign: "-" },
  przejecie: { name: "Przejęcie obowiązków", verb: "nie zastępujemy, obowiązki przejmuje inne stanowisko", sign: "-" },
  redukcja: { name: "Mniejszy zespół", verb: "nie zastępujemy, zespół maleje przez naturalne odejście", sign: "-" },
  nowe: { name: "Nowe miejsca", verb: "rekrutacja na nowe miejsca", sign: "+" },
};

/** Roczny koszt etatu inżyniera z narzutami (do bilansu planu). */
export const ETAT = 180000;

/** Ile miejsc w danym roku ma już następcę (tych nie zdejmujemy z planu). */
export const takenIn = (taken: Set<string>, pos: string, y: number) => [...taken].filter((id) => id === `${pos}-${y}` || id.startsWith(`${pos}-${y}-`) && !id.includes("-n")).length;
/** Wolne (bez następcy) zwalniane miejsca stanowiska w roku. */
export const freeOut = (p: Position, y: number, taken: Set<string>) => Math.max(0, (p.out[y] ?? 0) - takenIn(taken, p.id, y));

let TAKEN = new Set<string>();
const firstOut = (p: Position | undefined, from = YEARS[0]) => (p ? YEARS.find((y) => y >= from && freeOut(p, y, TAKEN) > 0) : undefined);
const lastOut = (p: Position | undefined) => (p ? [...YEARS].reverse().find((y) => freeOut(p, y, TAKEN) > 0) : undefined);
const outs = (p: Position | undefined) => (p ? YEARS.reduce((a, y) => a + (p.out[y] ?? 0), 0) : 0);

/**
 * Propozycje asystenta z danych planu (bez AI): biorą lata odejść z aktualnego eksportu kadr.
 * Stanowisk wymaganych prawem (inżynier górnik, kierownik ruchu zakładu górniczego) nie proponujemy likwidować.
 */
export function suggest(positions: Position[], taken: Set<string> = new Set()): Change[] {
  TAKEN = taken;
  const by = (id: string) => positions.find((p) => p.id === id);
  const out: Change[] = [];
  const lab = by("lab"), prz = by("prz"), eur = by("eur");
  const yLab = firstOut(lab, 2028);
  if (yLab) out.push({
    id: "s-lab-auto", kind: "auto", pos: "lab", year: yLab, count: 1, by: "asystent", capex: 1400000,
    title: "Automatyczne laboratorium: robot do próbek i analizator XRF on-line",
    why: `Z laboratorium odchodzi ${outs(lab)} ${outs(lab) === 1 ? "osoba" : "osoby"} do 2034, a kandydatów z inżynierii materiałowej jest mało. Robot przejmuje rutynowe oznaczenia co godzinę; specjaliści zostają do interpretacji wyników i reklamacji.`,
  });
  const yPrz = firstOut(prz);
  if (yPrz) out.push({
    id: "s-prz-apc", kind: "przejecie", pos: "prz", to: "tp", year: yPrz, count: 1, by: "asystent", capex: 600000,
    title: "System APC na młynach, planowanie przejmuje technolog",
    why: "Na stanowisko inżyniera przemiału nikt nie zgłosił się na mistrza. System zaawansowanego sterowania (APC) prowadzi młyny sam, a planowanie produkcji przejmuje technolog pieca.",
  });
  const yEur = lastOut(eur);
  if (yEur && outs(eur) >= 4) out.push({
    id: "s-eur-red", kind: "redukcja", pos: "eur", year: yEur, count: 1, by: "asystent",
    title: "Mniej elektryków po modernizacji rozdzielni",
    why: `Elektryków odchodzi ${outs(eur)} do 2034. Po wymianie rozdzielni SN na bezobsługowe przeglądów jest mniej, więc ostatniego odejścia nie zastępujemy. Bez zwolnień.`,
  });
  out.push(
    {
      id: "s-rdf-spec", kind: "nowe", pos: "rdf", year: 2028, count: 1, by: "asystent", project: "Paliwa alternatywne (RDF), 2028",
      newPos: { id: "rdf", name: "Specjalista ds. paliw alternatywnych", dept: "Produkcja", fields: ["Inżynieria chemiczna", "Energetyka", "Inżynieria materiałowa"] },
      title: "Nowa instalacja podawania paliw alternatywnych",
      why: "Więcej paliw z odpadów (RDF) obniża koszt paliwa i emisję CO₂. Ktoś musi odpowiadać za jakość paliwa, dostawców i wpływ na proces w piecu.",
    },
    {
      id: "s-rdf-aur", kind: "nowe", pos: "aur", year: 2028, count: 1, by: "asystent", project: "Paliwa alternatywne (RDF), 2028",
      title: "Dodatkowy automatyk do instalacji RDF",
      why: "Nowa instalacja to nowe przenośniki, dozowniki i sterowniki. Bez dodatkowej osoby obecny zespół automatyki będzie przeciążony.",
    },
    {
      id: "s-cem-lab", kind: "nowe", pos: "lab", year: 2030, count: 1, by: "asystent", project: "Cementy niskoemisyjne CEM II/C, 2030",
      title: "Specjalista do rozwoju cementów niskoemisyjnych",
      why: "Nowe receptury z mniejszą ilością klinkieru to rozwój produktu: badania, certyfikacja i wsparcie klientów. To praca rozwojowa, której robot w laboratorium nie przejmie.",
    },
  );
  return out;
}

/** Plan po zmianach: mniej zwalnianych miejsc (cut), nowe miejsca (add), nowe stanowiska jako nowe wiersze. */
export function applyChanges(base: Position[], changes: Change[], taken: Set<string> = new Set()): Position[] {
  const list: Position[] = base.map((p) => ({ ...p, out: { ...p.out } }));
  for (const c of changes) {
    let p = list.find((x) => x.id === c.pos);
    if (!p && c.kind === "nowe" && c.newPos) {
      p = { id: c.newPos.id, name: c.newPos.name, dept: c.newPos.dept, fields: c.newPos.fields, master: null, out: {}, isNew: true };
      list.push(p);
    }
    if (!p) continue;
    if (c.kind === "nowe") {
      p.add = { ...p.add, [c.year]: (p.add?.[c.year] ?? 0) + c.count };
    } else {
      const n = Math.min(c.count, freeOut(p, c.year, taken));
      if (!n) continue;
      p.out[c.year] -= n;
      p.cut = { ...p.cut, [c.year]: (p.cut?.[c.year] ?? 0) + n };
    }
  }
  return list;
}

/** Bilans planu: zastępstwa, miejsca bez zastępstwa, nowe miejsca i koszt w skali roku. */
export function balance(positions: Position[]) {
  let repl = 0, cut = 0, add = 0;
  for (const p of positions) for (const y of YEARS) { repl += p.out[y] ?? 0; cut += p.cut?.[y] ?? 0; add += p.add?.[y] ?? 0; }
  return { repl, cut, add, net: add - cut, yearly: (add - cut) * ETAT };
}

export const zl = (n: number) => `${Math.round(n / 1000).toLocaleString("pl-PL")} tys. zł`;
