"use client";

import { createContext, useContext, useMemo, useState } from "react";
import { EVENTS0, PEOPLE, POSITIONS, PRACTICES0, TASKS, type Guest, type Person, type Position, type Practice, type Proposal, type Step, type Task, type WEvent } from "./mock";
import type { ImportResult } from "./importer";
import { CRITERIA0, THRESH0, type AiResult, type Criterion } from "./criteria";
import { applyChanges, suggest, type Change, type ChangeStatus } from "./changes";
import { MAP0, META0, OVERRIDES0, STAFF0, forecast, norm, outsOf, withOuts, type Employee, type Forecast, type Override, type StaffMeta } from "./staff";

/** Stan prototypu w pamięci przeglądarki: zmiany widać we wszystkich zakładkach do odświeżenia strony. */
type Store = {
  people: Person[];
  updatePerson: (id: string, patch: Partial<Person>) => void;
  addPerson: (p: Person) => void;
  priority: Set<string>;
  togglePriority: (pos: string) => void;
  tasks: Task[];
  /** Zwraca id nowej sprawy (np. żeby podmienić szablon na szkic AI). */
  addTask: (t: Omit<Task, "id">) => string;
  updateTask: (id: string, patch: Partial<Task>) => void;
  done: Set<string>;
  markDone: (id: string) => void;
  later: Set<string>;
  markLater: (id: string) => void;
  openTasks: Task[];
  tasksOpen: string | null | false; // false = zamknięte, null = wszystkie, string = stanowisko
  showTasks: (pos: string | null | false) => void;
  toast: string | null;
  say: (m: string) => void;
  profile: string | null;
  openProfile: (id: string | null) => void;
  events: WEvent[];
  addEvent: (e: Omit<WEvent, "id" | "guests">) => void;
  setGuest: (eventId: string, person: string, status: Guest["status"]) => void;
  togglePresent: (eventId: string, person: string) => void;
  practices: Practice[];
  propose: (practiceId: string, p: Omit<Proposal, "status">) => void;
  decide: (practiceId: string, person: string, status: Proposal["status"]) => void;
  messages: Msg[];
  sendMsg: (person: string, text: string, from?: Msg["from"]) => void;
  /** Aktualni pracownicy z eksportu kadr i prognoza odejść, która zasila plan sukcesji. */
  staff: Employee[];
  staffMeta: StaffMeta;
  overrides: Record<string, Override>;
  setOverride: (id: string, o: Override | null) => void;
  titleMap: Record<string, string>;
  mapTitle: (title: string, pos: string) => void;
  applyImport: (r: ImportResult) => void;
  forecast: Forecast[];
  /** Stanowiska planu z liczbą zwalnianych miejsc wyliczoną z eksportu (zamiast danych przykładowych). */
  positions: Position[];
  /** Plan przed zmianami w zespole (same zastępstwa z eksportu kadr). */
  basePositions: Position[];
  /** Zmiany w zespole: propozycje asystenta i AI oraz zmiany dodane przez kadry, ze statusem. */
  changes: (Change & { status: ChangeStatus })[];
  setChangeStatus: (id: string, s: ChangeStatus) => void;
  addChanges: (c: Change[], s?: ChangeStatus) => void;
  /** Karta kryteriów dopasowania (edytowalna w zakładce „Kryteria dopasowania”). */
  criteria: Criterion[];
  setCriteria: (c: Criterion[]) => void;
  thresh: typeof THRESH0;
  setThresh: (t: typeof THRESH0) => void;
  /** Oceny modelu językowego (klucz `${stanowisko}:${osoba}`), dopisywane po „Oceń przez AI”. */
  aiScores: Record<string, AiResult>;
  mergeAi: (r: Record<string, AiResult>) => void;
};

/** Wiadomość w aplikacji: kadry piszą z profilu, student widzi ją w telefonie i może odpisać. */
export type Msg = { id: string; person: string; from: "warta" | "student"; text: string; when: string };
const MSGS0: Msg[] = [
  { id: "m1", person: "kacper", from: "warta", when: "3 dni temu", text: "Gratulacje 1. miejsca w konkursie PŁ! Dr Lis poleciła Cię na płatną praktykę w automatyce UR latem 2027. Odezwiemy się w sprawie terminu. Dominika, kadry Warty" },
  { id: "m2", person: "kacper", from: "student", when: "2 dni temu", text: "Dziękuję! Lipiec i sierpień mi pasują." },
];

/** Co daje obecność na wydarzeniu: konkurs → krok „Projekt”, praktyki → „Praktyka”, reszta → wpis w historii. */
const PRESENCE_STEP: Partial<Record<WEvent["type"], Step>> = { konkurs: "projekt", praktyki: "praktyka" };
const ORDER: Step[] = ["pula", "projekt", "praktyka", "stypendium", "etat"];

const Ctx = createContext<Store | null>(null);

export function StoreProvider({ children }: { children: React.ReactNode }) {
  const [people, setPeople] = useState<Person[]>(PEOPLE);
  const [priority, setPriority] = useState<Set<string>>(new Set(POSITIONS.filter((p) => p.critical).map((p) => p.id)));
  const [tasks, setTasks] = useState<Task[]>(TASKS);
  const [done, setDone] = useState<Set<string>>(new Set());
  const [later, setLater] = useState<Set<string>>(new Set());
  const [tasksOpen, showTasks] = useState<string | null | false>(false);
  const [toast, setToast] = useState<string | null>(null);
  const [profile, openProfile] = useState<string | null>(null);
  const [events, setEvents] = useState<WEvent[]>(EVENTS0);
  const [practices, setPractices] = useState<Practice[]>(PRACTICES0);
  const [messages, setMessages] = useState<Msg[]>(MSGS0);
  const [criteria, setCriteria] = useState<Criterion[]>(CRITERIA0);
  const [thresh, setThresh] = useState(THRESH0);
  const [aiScores, setAiScores] = useState<Record<string, AiResult>>({});
  const [staff, setStaff] = useState<Employee[]>(STAFF0);
  const [staffMeta, setStaffMeta] = useState<StaffMeta>(META0);
  const [overrides, setOverrides] = useState<Record<string, Override>>(OVERRIDES0);
  const [titleMap, setTitleMap] = useState<Record<string, string>>(MAP0);
  const fc = useMemo(() => forecast(staff, overrides, titleMap), [staff, overrides, titleMap]);
  const basePositions = useMemo(() => withOuts(outsOf(fc)), [fc]);
  const [custom, setCustom] = useState<Change[]>([]);
  const [chStatus, setChStatus] = useState<Record<string, ChangeStatus>>({});
  const taken = useMemo(() => new Set(people.flatMap((p) => (p.slot ? [p.slot] : []))), [people]);
  // Propozycje liczymy raz z planu startowego, żeby nie znikały przy przypisywaniu następców.
  const seed = useMemo(() => suggest(basePositions, taken), [basePositions]); // eslint-disable-line react-hooks/exhaustive-deps
  const changes = useMemo(() => [...seed, ...custom].map((c) => ({ ...c, status: chStatus[c.id] ?? "proposed" })), [seed, custom, chStatus]);
  const positions = useMemo(() => applyChanges(basePositions, changes.filter((c) => c.status === "accepted"), taken), [basePositions, changes, taken]);

  const value = useMemo<Store>(() => ({
    people,
    updatePerson: (id, patch) => setPeople((ps) => ps.map((p) => (p.id === id ? { ...p, ...patch } : p))),
    addPerson: (p) => setPeople((ps) => [p, ...ps]),
    priority,
    togglePriority: (pos) => setPriority((s) => { const n = new Set(s); if (n.has(pos)) n.delete(pos); else n.add(pos); return n; }),
    tasks,
    addTask: (t) => { const id = `t${Date.now()}${Math.random().toString(36).slice(2, 6)}`; setTasks((ts) => [{ ...t, id }, ...ts]); return id; },
    updateTask: (id, patch) => setTasks((ts) => ts.map((t) => (t.id === id ? { ...t, ...patch } : t))),
    done,
    markDone: (id) => setDone((s) => new Set(s).add(id)),
    later,
    markLater: (id) => setLater((s) => new Set(s).add(id)),
    openTasks: tasks.filter((t) => !done.has(t.id) && !later.has(t.id)),
    tasksOpen,
    showTasks,
    toast,
    say: (m) => { setToast(m); setTimeout(() => setToast((cur) => (cur === m ? null : cur)), 3200); },
    profile,
    openProfile,
    events,
    addEvent: (e) => setEvents((es) => [...es, { ...e, id: `e${Date.now()}`, guests: [] }].sort((a, b) => a.date.localeCompare(b.date))),
    setGuest: (eventId, person, status) => setEvents((es) => es.map((e) => {
      if (e.id !== eventId) return e;
      const has = e.guests.some((g) => g.person === person);
      return { ...e, guests: has ? e.guests.map((g) => (g.person === person ? { ...g, status } : g)) : [...e.guests, { person, status }] };
    })),
    togglePresent: (eventId, person) => {
      const ev = events.find((e) => e.id === eventId);
      const g = ev?.guests.find((x) => x.person === person);
      if (!ev || !g) return;
      setEvents((es) => es.map((e) => (e.id !== eventId ? e : { ...e, guests: e.guests.map((x) => (x.person === person ? { ...x, present: !x.present, status: "going" } : x)) })));
      if (!g.present) {
        const step = PRESENCE_STEP[ev.type];
        setPeople((ps) => ps.map((p) => {
          if (p.id !== person) return p;
          const up = step && ORDER.indexOf(step) > ORDER.indexOf(p.step) ? step : p.step;
          return { ...p, step: up, last: `Obecność: ${ev.title}`, lastWhen: "dziś", history: [["dziś", `Obecność: ${ev.title}`], ...p.history] };
        }));
      }
    },
    practices,
    propose: (id, p) => setPractices((ps) => ps.map((x) => (x.id !== id || x.proposals.some((q) => q.person === p.person) ? x : { ...x, proposals: [...x.proposals, { ...p, status: "proposed" }] }))),
    decide: (id, person, status) => {
      const pr = practices.find((x) => x.id === id);
      setPractices((ps) => ps.map((x) => (x.id !== id ? x : { ...x, proposals: x.proposals.map((q) => (q.person === person ? { ...q, status } : q)) })));
      if (status === "confirmed" && pr) {
        setPeople((ps) => ps.map((p) => (p.id !== person ? p : { ...p, last: `Przyjęty na praktykę: ${pr.title}`, lastWhen: "dziś", history: [["dziś", `Przyjęty na płatną praktykę 2027: ${pr.title}`], ...p.history] })));
      }
    },
    messages,
    sendMsg: (person, text, from = "warta") => {
      setMessages((ms) => [...ms, { id: `m${Date.now()}`, person, from, text, when: "teraz" }]);
      if (from === "warta") setPeople((ps) => ps.map((p) => (p.id !== person ? p : { ...p, last: "Wiadomość w aplikacji", lastWhen: "dziś", history: [["dziś", `Wiadomość w aplikacji: ${text.length > 60 ? text.slice(0, 60) + "…" : text}`], ...p.history] })));
    },
    staff,
    staffMeta,
    overrides,
    setOverride: (id, o) => setOverrides((m) => { const n = { ...m }; if (o) n[id] = o; else delete n[id]; return n; }),
    titleMap,
    mapTitle: (title, pos) => setTitleMap((m) => ({ ...m, [norm(title)]: pos })),
    applyImport: (r) => {
      const ids = new Set(r.rows.map((e) => e.id));
      setStaff(r.rows);
      setStaffMeta({ file: r.file, date: new Date().toISOString().slice(0, 10), rows: r.rows.length });
      // Korekty zostają dla osób, które są w nowym eksporcie (po numerze ewidencyjnym).
      setOverrides((m) => Object.fromEntries(Object.entries(m).filter(([id]) => ids.has(id))));
    },
    forecast: fc,
    positions,
    basePositions,
    changes,
    setChangeStatus: (id, st) => setChStatus((m) => ({ ...m, [id]: st })),
    addChanges: (cs, st = "proposed") => {
      setCustom((xs) => [...xs, ...cs.filter((c) => !xs.some((x) => x.id === c.id))]);
      if (st !== "proposed") setChStatus((m) => ({ ...m, ...Object.fromEntries(cs.map((c) => [c.id, st])) }));
    },
    criteria,
    setCriteria,
    thresh,
    setThresh,
    aiScores,
    mergeAi: (r) => setAiScores((m) => ({ ...m, ...r })),
  }), [people, priority, tasks, done, later, tasksOpen, toast, profile, events, practices, messages, staff, staffMeta, overrides, titleMap, fc, positions, basePositions, changes, criteria, thresh, aiScores]);

  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function useStore(): Store {
  const s = useContext(Ctx);
  if (!s) throw new Error("Brak StoreProvider");
  return s;
}
