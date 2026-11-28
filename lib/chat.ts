import { z } from "zod";
import { BAD_HIRE, CONTEST, COST_PER_HIRE, COST_TOTAL, COSTS, EVENT_TYPES, HIRES_PER_YEAR, KPI, OFFERS, PILOT, STEPS, TODAY, UNIS, slots } from "./mock";
import * as rules from "./rules";
import { GROUPS, KNOCKOUTS, PROFILES } from "./criteria";
import type { useStore } from "./store";
import type { ScoutState } from "./scout/types";

type Store = ReturnType<typeof useStore>;
const text = z.string().trim().min(1).max(4000);
const year = z.number().int().min(1900).max(2200);
const points = z.number().int().min(0).max(100);
const step = z.enum(["pula", "projekt", "praktyka", "stypendium", "etat"]);
const personFields = {
  name: text, home: text, km: z.number().nonnegative(), school: text, field: text, year: text,
  grad: year, step, email: z.email().optional(), note: text.optional(), club: text.optional(),
  certs: z.array(text).optional(), relocate: z.boolean().optional(), score: z.number().min(1).max(5).optional(), hire: z.boolean().optional(),
};
const task = z.object({ person: text, pos: text, due: text, kind: text, why: text, action: text, channel: z.enum(["SMS", "E-mail"]), message: text });
const criterion = z.object({ name: text, what: text, source: text, w: z.object({ zast: points, nowe: points }),
  levels: z.array(z.object({ pts: z.number().int().min(0).max(10), text })).min(1) });

export const command = z.discriminatedUnion("op", [
  z.object({ op: z.literal("dodaj_kandydata"), dane: z.object(personFields) }),
  z.object({ op: z.literal("zmien_kandydata"), person: text, dane: z.object(personFields).partial() }),
  z.object({ op: z.literal("przypisz_miejsce"), person: text, slot: text.nullable() }),
  z.object({ op: z.literal("dodaj_notatke"), person: text, text }),
  z.object({ op: z.literal("wyslij_wiadomosc"), person: text, text }),
  z.object({ op: z.literal("ustaw_priorytet"), pos: text, priority: z.boolean() }),
  z.object({ op: z.literal("dodaj_sprawe"), dane: task }),
  z.object({ op: z.literal("zmien_sprawe"), id: text, dane: task.partial() }),
  z.object({ op: z.literal("zamknij_sprawe"), id: text, status: z.enum(["gotowe", "odlozone"]) }),
  z.object({ op: z.literal("dodaj_wydarzenie"), title: text, city: text, date: z.iso.date(), type: z.enum(["zaklad","uczelnia","konkurs","region","szkola","autokar","praktyki"]), capacity: z.number().int().positive().optional(), gains: z.array(text) }),
  z.object({ op: z.literal("ustaw_udzial"), id: text, person: text, status: z.enum(["going","waiting","declined"]) }),
  z.object({ op: z.literal("ustaw_obecnosc"), id: text, person: text, present: z.boolean() }),
  z.object({ op: z.literal("zglos_na_praktyke"), id: text, person: text, by: text, uni: text }),
  z.object({ op: z.literal("rozpatrz_praktyke"), id: text, person: text, status: z.enum(["confirmed","rejected"]) }),
  z.object({ op: z.literal("korekta_odejscia"), id: text, year: year.nullable(), note: text }),
  z.object({ op: z.literal("mapuj_stanowisko"), title: text, pos: z.string() }),
  z.object({ op: z.literal("zmien_kryterium"), id: text, dane: criterion.partial() }),
  z.object({ op: z.literal("ustaw_progi"), fit: points, maybe: points }),
  z.object({ op: z.literal("szukaj_sygnalow") }),
  z.object({ op: z.literal("status_sygnalu"), id: text, status: z.enum(["new","planned","dismissed"]) }),
]);
export type Command = z.infer<typeof command>;

export function chatData(s: Store, scout: ScoutState | null) {
  const miejsca = slots(s.people, s.positions);
  return {
    kandydaci: s.people, miejsca: miejsca.map(x => ({ id: x.id, pos: x.pos.id, rok: x.year, osoba: x.person?.id })),
    plan_do_2034: s.positions.map(p => {
      const planned = miejsca.filter(x => x.pos.id === p.id && x.year <= 2034);
      const assigned = planned.filter(x => x.person).length;
      return { stanowisko: p.name, miejsca: planned.length, z_nastepca: assigned, bez_nastepcy: planned.length - assigned };
    }),
    stanowiska: s.positions.map(p => ({ ...p, priority: s.priority.has(p.id) })),
    pracownicy_i_prognozy: s.forecast, eksport: [s.staffMeta], mapa_stanowisk: Object.entries(s.titleMap),
    sprawy: s.tasks.map(t => ({ ...t, status: s.done.has(t.id) ? "gotowe" : s.later.has(t.id) ? "odlozone" : "otwarte" })),
    wydarzenia: s.events, praktyki: s.practices, wiadomosci: s.messages, kryteria: s.criteria,
    ustawienia_oceny: [{ ...s.thresh, GROUPS, PROFILES, KNOCKOUTS }], uczelnie: Object.entries(UNIS),
    program: [{ TODAY, STEPS, COSTS, COST_TOTAL, COST_PER_HIRE, HIRES_PER_YEAR, BAD_HIRE, KPI, OFFERS, PILOT, CONTEST, EVENT_TYPES, ...rules }],
    sygnaly: scout?.signals ?? [], wyszukiwanie: [scout ? { lastRun: scout.lastRun, queries: scout.queries, schedule: scout.schedule, running: scout.running } : "Dane niedostępne"],
  };
}

function requireValue<T>(value: T | undefined, message: string): T {
  if (value === undefined) throw new Error(message);
  return value;
}

export async function applyCommand(s: Store, a: Command) {
  const person = (id: string) => requireValue(s.people.find(p => p.id === id), "Nie znaleziono kandydata.");
  const position = (id: string) => requireValue(s.positions.find(p => p.id === id), "Nie znaleziono stanowiska.");
  if ("person" in a) person(a.person);
  switch (a.op) {
    case "dodaj_kandydata":
      return s.addPerson({ ...a.dane, id: crypto.randomUUID(), history: [], last: "Dodano do programu", lastWhen: "dziś" });
    case "zmien_kandydata": return s.updatePerson(a.person, a.dane);
    case "przypisz_miejsce":
      if (a.slot && !slots(s.people, s.positions).some(x => x.id === a.slot && (!x.person || x.person.id === a.person))) throw new Error("Miejsce nie istnieje lub jest już zajęte.");
      return s.updatePerson(a.person, { slot: a.slot ?? undefined });
    case "dodaj_notatke": return s.updatePerson(a.person, { notes: [a.text, ...(person(a.person).notes ?? [])] });
    case "wyslij_wiadomosc": return s.sendMsg(a.person, a.text);
    case "ustaw_priorytet":
      position(a.pos);
      if (s.priority.has(a.pos) !== a.priority) s.togglePriority(a.pos);
      return;
    case "dodaj_sprawe":
    case "zmien_sprawe":
      if (a.dane.person) person(a.dane.person);
      if (a.dane.pos) position(a.dane.pos);
      if (a.op === "dodaj_sprawe") { s.addTask(a.dane); return; }
      requireValue(s.tasks.find(t => t.id === a.id), "Nie znaleziono sprawy.");
      return s.updateTask(a.id, a.dane);
    case "zamknij_sprawe":
      requireValue(s.openTasks.find(t => t.id === a.id), "Sprawa nie jest otwarta.");
      return a.status === "gotowe" ? s.markDone(a.id) : s.markLater(a.id);
    case "dodaj_wydarzenie": {
      const { op, ...event } = a;
      return s.addEvent(event);
    }
    case "ustaw_udzial":
    case "ustaw_obecnosc": {
      const event = requireValue(s.events.find(e => e.id === a.id), "Nie znaleziono wydarzenia.");
      const existingGuest = event.guests.find(g => g.person === a.person);
      const needsPlace = a.op === "ustaw_udzial" ? a.status === "going" : a.present;
      if (needsPlace && existingGuest?.status !== "going" && event.capacity !== undefined && event.guests.filter(g => g.status === "going").length >= event.capacity)
        throw new Error("Brak wolnych miejsc na wydarzeniu.");
      if (a.op === "ustaw_udzial") return s.setGuest(a.id, a.person, a.status);
      const guest = requireValue(existingGuest, "Brak zgłoszenia na wydarzenie.");
      if (Boolean(guest.present) !== a.present) s.togglePresent(a.id, a.person);
      return;
    }
    case "zglos_na_praktyke":
    case "rozpatrz_praktyke": {
      const practice = requireValue(s.practices.find(p => p.id === a.id), "Nie znaleziono praktyki.");
      const existing = practice.proposals.find(p => p.person === a.person);
      if (a.op === "zglos_na_praktyke") {
        if (existing) throw new Error("Kandydat został już zgłoszony.");
        return s.propose(a.id, { person: a.person, by: a.by, uni: a.uni });
      }
      if (existing?.status !== "proposed") throw new Error("Brak oczekującego zgłoszenia.");
      if (a.status === "confirmed" && practice.proposals.filter(p => p.status === "confirmed").length >= practice.places) throw new Error("Brak wolnych miejsc.");
      return s.decide(a.id, a.person, a.status);
    }
    case "korekta_odejscia":
      requireValue(s.staff.find(e => e.id === a.id), "Nie znaleziono pracownika.");
      return s.setOverride(a.id, a.year === null ? null : { year: a.year, when: TODAY, note: a.note });
    case "mapuj_stanowisko":
      if (a.pos) position(a.pos);
      return s.mapTitle(a.title, a.pos);
    case "zmien_kryterium":
      requireValue(s.criteria.find(c => c.id === a.id), "Nie znaleziono kryterium.");
      return s.setCriteria(s.criteria.map(c => c.id === a.id ? { ...c, ...a.dane } : c));
    case "ustaw_progi":
      if (a.maybe > a.fit) throw new Error("Próg „pasuje” musi być co najmniej równy progowi „do rozważenia”.");
      return s.setThresh({ fit: a.fit, maybe: a.maybe });
    case "szukaj_sygnalow":
    case "status_sygnalu": {
      const response = await fetch("/api/signals", a.op === "szukaj_sygnalow" ? { method: "POST" } : {
        method: "PATCH", headers: { "content-type": "application/json" }, body: JSON.stringify({ id: a.id, status: a.status }),
      });
      if (!response.ok) throw new Error("Nie udało się zapisać polecenia wyszukiwania.");
      if (a.op === "status_sygnalu") {
        const state: ScoutState = await response.json();
        if (!state.signals.some(signal => signal.id === a.id && signal.status === a.status))
          throw new Error("Nie znaleziono wskazanego sygnału.");
      }
    }
  }
}
