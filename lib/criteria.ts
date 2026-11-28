/* ---------- Kryteria dopasowania kandydata do miejsca ----------
 * Karta ocen dla modelu językowego: 10 kryteriów w skali 0–10, ważonych do 100 punktów.
 * Model czyta pełny profil (historia, notatki, oceny) i dla każdego kryterium wybiera poziom z opisu.
 * W aplikacji te same poziomy liczymy regułami z danych profilu, żeby ranking działał od razu.
 */
import { LEVEL, fits, type Person, type Position } from "./mock";

export type Profile = "zast" | "nowe";
export type Level = { pts: number; text: string };
export type Group = "kompetencje" | "zaangazowanie" | "zostanie" | "termin";
export type Criterion = { id: string; group: Group; name: string; what: string; source: string; w: Record<Profile, number>; levels: Level[] };
export type Target = { pos: Position; year: number };

export const GROUPS: Record<Group, { name: string; hint: string }> = {
  kompetencje: { name: "Kompetencje", hint: "czy umie albo szybko się nauczy" },
  zaangazowanie: { name: "Zaangażowanie", hint: "czy chce i to pokazał" },
  zostanie: { name: "Szansa, że zostanie", hint: "czy nie odejdzie po roku" },
  termin: { name: "Termin", hint: "czy zdąży przed odejściem mistrza" },
};

export const PROFILES: Record<Profile, { name: string; hint: string }> = {
  zast: { name: "Zastępstwo po odejściu", hint: "liczy się zdążenie z nauką od mistrza przed jego odejściem" },
  nowe: { name: "Nowe stanowisko", hint: "rozbudowa zespołu: mniej waży termin, bardziej kompetencje i uprawnienia" },
};

export const CRITERIA0: Criterion[] = [
  {
    id: "kierunek", group: "kompetencje", name: "Kierunek studiów a stanowisko", source: "profil: uczelnia, kierunek",
    what: "Czy kierunek przygotowuje do pracy na tym stanowisku.",
    w: { zast: 15, nowe: 20 },
    levels: [
      { pts: 10, text: "Kierunek z listy stanowiska (np. automatyka dla automatyka utrzymania ruchu)" },
      { pts: 6, text: "Kierunek pokrewny, techniczny (np. mechatronika dla elektryka)" },
      { pts: 2, text: "Inny kierunek techniczny" },
      { pts: 0, text: "Kierunek nietechniczny" },
    ],
  },
  {
    id: "kolo", group: "kompetencje", name: "Koło naukowe i projekty branżowe", source: "profil, historia: konkurs, koło, temat pracy",
    what: "Czy zajmował się tematami bliskimi cementowni: piec, młyny, materiały budowlane, złoże.",
    w: { zast: 10, nowe: 12 },
    levels: [
      { pts: 10, text: "Koło lub projekt o cemencie, materiałach budowlanych, pieców i młynów; konkurs na danych Warty" },
      { pts: 7, text: "Przemysł procesowy lub ciężki: energetyka, górnictwo, chemia, automatyka przemysłowa" },
      { pts: 4, text: "Inne koło naukowe techniczne" },
      { pts: 0, text: "Brak kół i projektów" },
    ],
  },
  {
    id: "ocena", group: "kompetencje", name: "Ocena opiekuna praktyki", source: "ocena opiekuna (3 pytania w telefonie)",
    what: "Jak mistrz ocenił pracę na praktyce w zakładzie.",
    w: { zast: 15, nowe: 15 },
    levels: [
      { pts: 10, text: "5/5 i „zatrudniłbym: tak”" },
      { pts: 8, text: "5/5 albo 4/5 i „zatrudniłbym: tak”" },
      { pts: 6, text: "4/5" },
      { pts: 3, text: "3/5" },
      { pts: 0, text: "Nie był jeszcze na praktyce albo ocena niższa niż 3/5" },
    ],
  },
  {
    id: "uprawnienia", group: "kompetencje", name: "Uprawnienia i kursy", source: "profil: uprawnienia",
    what: "Uprawnienia potrzebne od pierwszego dnia: SEP, UDT, BHP przy pracach szczególnych.",
    w: { zast: 5, nowe: 8 },
    levels: [
      { pts: 10, text: "Dwa lub więcej uprawnień (np. SEP G1 i SEP E1)" },
      { pts: 6, text: "Jedno uprawnienie" },
      { pts: 0, text: "Brak (zrobi je w programie)" },
    ],
  },
  {
    id: "etap", group: "zaangazowanie", name: "Etap w programie", source: "program: etap",
    what: "Jak daleko doszedł w ścieżce Warty.",
    w: { zast: 10, nowe: 8 },
    levels: [
      { pts: 10, text: "Etat" }, { pts: 9, text: "Stypendium z umową" }, { pts: 6, text: "Płatna praktyka" },
      { pts: 3, text: "Konkurs projektowy" }, { pts: 0, text: "Tylko kontakt" },
    ],
  },
  {
    id: "aktywnosc", group: "zaangazowanie", name: "Zaangażowanie i inicjatywa", source: "historia: wydarzenia, wiadomości, konkursy",
    what: "Czy sam szuka kontaktu, przychodzi na wydarzenia, odpisuje.",
    w: { zast: 10, nowe: 10 },
    levels: [
      { pts: 10, text: "Miejsce na podium w konkursie, sam się zgłosił albo 3+ aktywności w roku" },
      { pts: 6, text: "1–2 aktywności w roku (wydarzenie, odpowiedź, praktyka)" },
      { pts: 3, text: "Tylko zapis kodem QR" },
      { pts: 1, text: "Cisza: nie odpisuje od ponad 2 miesięcy" },
    ],
  },
  {
    id: "odleglosc", group: "zostanie", name: "Odległość domu od zakładu", source: "profil: miejscowość rodzinna",
    what: "Im bliżej domu, tym większa szansa, że zostanie na lata.",
    w: { zast: 12, nowe: 12 },
    levels: [
      { pts: 10, text: "Do 20 km" }, { pts: 7, text: "21–50 km" }, { pts: 4, text: "51–100 km" }, { pts: 1, text: "Ponad 100 km" },
    ],
  },
  {
    id: "wiezi", group: "zostanie", name: "Związek z regionem", source: "profil, umowa stypendialna",
    what: "Rodzina w regionie albo podpisana deklaracja przeprowadzki.",
    w: { zast: 5, nowe: 5 },
    levels: [
      { pts: 10, text: "Mieszka do 50 km albo podpisał deklarację przeprowadzki" },
      { pts: 5, text: "Rodzina w regionie, sam mieszka dalej" },
      { pts: 0, text: "Brak związku z regionem" },
    ],
  },
  {
    id: "termin", group: "termin", name: "Gotowość na czas", source: "rok dyplomu, rok odejścia",
    what: "Zastępstwo: ile lat popracuje z mistrzem przed jego odejściem. Nowe stanowisko: czy będzie gotowy na otwarcie.",
    w: { zast: 13, nowe: 5 },
    levels: [
      { pts: 10, text: "Dyplom co najmniej 2 lata przed odejściem (nowe: gotowy na otwarcie)" },
      { pts: 7, text: "Dyplom rok przed odejściem" },
      { pts: 3, text: "Dyplom w roku odejścia (uczy się na praktyce i stypendium)" },
    ],
  },
  {
    id: "motywacja", group: "zaangazowanie", name: "Motywacja do pracy w Warcie", source: "notatki z rozmów, wiadomości",
    what: "Co mówi o planach: praca w regionie, praca zmianowa, rozwój w zakładzie.",
    w: { zast: 5, nowe: 5 },
    levels: [
      { pts: 10, text: "Mówi wprost, że chce pracować w Warcie albo wrócić w rodzinne strony" },
      { pts: 5, text: "Brak informacji, neutralnie" },
      { pts: 0, text: "Planuje pracę za granicą albo w dużym mieście" },
    ],
  },
];

export const THRESH0 = { fit: 70, maybe: 50 };

export const KNOCKOUTS = [
  "Brak pełnoletności albo zgody na przetwarzanie danych",
  "Kierunek nietechniczny",
  "Zastępstwo: dyplom dopiero po roku odejścia",
];

/* ---------- Ocena regułami (te same poziomy, które stosuje model) ---------- */

const has = (p: Person, re: RegExp) => re.test([p.club ?? "", p.last, ...(p.notes ?? []), p.note ?? "", ...p.history.map((h) => h[1])].join(" "));
const TECH = /automaty|mechatr|elektro|energet|mechani|materia|chemi|produkc|górnic|robot|maszyn/i;

function rate(id: string, p: Person, t: Target, prof: Profile): number {
  switch (id) {
    case "kierunek": return fits(p, t.pos) ? 10 : TECH.test(p.field) ? 2 : 0;
    case "kolo":
      if (has(p, /cement|klinkier|młyn|piec|materiał(y|ów) budowl|złoż|ceramik|Konkurs projektowy/i)) return 10;
      if (has(p, /energet|górnic|chemi|automatyki przemysł|procesow/i) && p.club) return 7;
      return p.club ? 4 : 0;
    case "ocena": {
      const s = p.score ?? 0;
      if (s >= 5 && p.hire) return 10;
      if (s >= 5 || (s >= 4 && p.hire)) return 8;
      return s >= 4 ? 6 : s >= 3 ? 3 : 0;
    }
    case "uprawnienia": return (p.certs?.length ?? 0) >= 2 ? 10 : p.certs?.length ? 6 : 0;
    case "etap": return [0, 3, 6, 9, 10][LEVEL[p.step]];
    case "aktywnosc": {
      if (has(p, /cisza/i)) return 1;
      if (has(p, /[12]\. miejsce|Napisał sam|sam się zgłosił/i)) return 10;
      const n = p.history.length;
      return n >= 3 ? 10 : n >= 1 && !/^(Targi|Święta w domu)/.test(p.history[0]?.[1] ?? "") ? 6 : n ? 3 : 0;
    }
    case "odleglosc": return p.km <= 20 ? 10 : p.km <= 50 ? 7 : p.km <= 100 ? 4 : 1;
    case "wiezi": return p.km <= 50 || p.relocate ? 10 : 0;
    case "termin": {
      const gap = t.year - p.grad;
      if (prof === "nowe") return gap >= 0 ? 10 : 0;
      return gap >= 2 ? 10 : gap === 1 ? 7 : gap === 0 ? 3 : 0;
    }
    case "motywacja":
      if (has(p, /chce (pracować|wrócić|zostać)|wrócić do|w regionie po studiach/i)) return 10;
      if (has(p, /za granic|Warszaw|duż(ym|e) mie/i)) return 0;
      return 5;
    default: return 0;
  }
}

export type Part = { c: Criterion; pts: number; w: number; got: number; level: Level | undefined };
export type Evaluation = { total: number; parts: Part[]; verdict: "fit" | "maybe" | "no"; ko?: string };

export function evaluate(p: Person, t: Target, criteria: Criterion[], prof: Profile = "zast", th = THRESH0): Evaluation {
  const sumW = criteria.reduce((a, c) => a + c.w[prof], 0) || 1;
  const parts = criteria.map((c) => {
    const pts = rate(c.id, p, t, prof);
    const w = c.w[prof];
    const level = [...c.levels].sort((a, b) => b.pts - a.pts).find((l) => pts >= l.pts) ?? c.levels.at(-1);
    return { c, pts, w, got: (w * pts) / 10, level };
  });
  const total = Math.round((parts.reduce((a, x) => a + x.got, 0) / sumW) * 100);
  const ko = !TECH.test(p.field) ? KNOCKOUTS[1] : prof === "zast" && p.grad > t.year ? KNOCKOUTS[2] : undefined;
  return { total: ko ? 0 : total, parts, ko, verdict: ko ? "no" : total >= th.fit ? "fit" : total >= th.maybe ? "maybe" : "no" };
}

export const VERDICT = { fit: "pasuje", maybe: "do rozważenia", no: "nie pasuje" } as const;

/** Kandydaci na miejsce: bez przypisanych, z pasującym kierunkiem i dyplomem na czas, od najlepszego. */
export function rankBy(t: Target, people: Person[], criteria: Criterion[], prof: Profile = "zast", th = THRESH0) {
  return people
    .filter((p) => !p.slot && p.grad <= t.year && fits(p, t.pos))
    .map((p) => ({ p, e: evaluate(p, t, criteria, prof, th) }))
    .sort((a, b) => b.e.total - a.e.total);
}

/** Instrukcja dla modelu językowego zbudowana z aktualnej karty. */
export function promptFor(criteria: Criterion[], prof: Profile, th = THRESH0) {
  const lines = criteria.map((c, i) => `${i + 1}. ${c.name} (waga ${c.w[prof]}): ${c.what}\n${[...c.levels].sort((a, b) => b.pts - a.pts).map((l) => `   ${l.pts} pkt: ${l.text}`).join("\n")}`);
  return `Jesteś asesorem w kadrach Cementowni Warta. Oceniasz, czy kandydat pasuje na miejsce: ${PROFILES[prof].name.toLowerCase()} (${PROFILES[prof].hint}).

Dla każdego kryterium wybierz jeden poziom (0–10) na podstawie profilu, historii, ocen i notatek. Nie zgaduj: gdy brak danych, wybierz najniższy poziom i napisz, czego brakuje.

${lines.join("\n\n")}

Wynik = suma (waga × punkty / 10), w skali 0–100.
Pasuje: od ${th.fit} pkt. Do rozważenia: ${th.maybe}–${th.fit - 1} pkt. Poniżej: nie pasuje.
Wykluczenia (wynik 0): ${KNOCKOUTS.join("; ")}.

Zwróć JSON: { "kryteria": [{ "id", "punkty", "uzasadnienie" }], "wynik", "werdykt", "co_sprawdzić_w_rozmowie" }.`;
}
