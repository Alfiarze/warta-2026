"use client";

import type { Person, Position, Task } from "./mock";
import { useStore, type Msg } from "./store";

/** Zapytanie do agenta „draft” (agents/warta_agents/drafts.py, DraftRequest). */
export type Recipient = {
  name: string; role?: "student" | "mistrz" | "uczelnia" | "inny"; school?: string; field?: string; year?: string;
  home?: string; km?: number; step?: string; last?: string; history?: string[]; notes?: string[];
};
export type DraftRequest = {
  channel: "SMS" | "E-mail" | "aplikacja"; purpose: string; recipient?: Recipient; facts?: string[];
  thread?: { sender: "warta" | "student"; text: string }[]; current?: string; instruction?: string;
};
export type Draft = { text: string; check: string[] };
/** Poprawka istniejącego szkicu: aktualna treść i polecenie. */
export type Tweak = { current?: string; instruction?: string };

export async function draft(req: DraftRequest): Promise<Draft> {
  let r: Response;
  try {
    r = await fetch("/api/ai/draft", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(req) });
  } catch {
    throw new Error("AI niedostępne: brak połączenia z serwerem.");
  }
  const body = await r.json().catch(() => null);
  if (!r.ok) throw new Error(typeof body?.detail === "string" ? body.detail : `Nie udało się pobrać szkicu (HTTP ${r.status}).`);
  if (typeof body?.text !== "string" || !body.text.trim() || !Array.isArray(body.check) || !body.check.every((item: unknown) => typeof item === "string")) {
    throw new Error("Serwer nie zwrócił poprawnego szkicu wiadomości.");
  }
  return body;
}

export const recipientOf = (p: Person): Recipient => ({
  name: p.name, role: "student", school: p.school, field: p.field, year: p.year, home: p.home, km: p.km, step: p.step, last: p.last,
  history: p.history.slice(0, 5).map(([d, t]) => `${d}: ${t}`), notes: p.notes?.slice(0, 5),
});

export const threadOf = (msgs: Msg[]) => msgs.slice(-8).map((m) => ({ sender: m.from, text: m.text }));

/** Fakty o stanowisku: nazwa, mistrz, rok zwolnienia miejsca. */
export function positionFacts(pos: Position | undefined, year?: number | string): string[] {
  if (!pos) return [];
  const m = pos.master;
  return [
    `Stanowisko: ${pos.name} (${pos.dept})`,
    m ? `Mistrz: ${m.name}, ${m.years} lat w Warcie, ${m.role}${m.confirmed ? "" : " (rola mistrza jeszcze niepotwierdzona)"}` : "Mistrz: jeszcze nie wybrany",
    ...(year ? [`Miejsce zwalnia się w ${year}`] : []),
  ];
}

/** Zapytanie dla sprawy z listy „Sprawy do wysłania”. */
export function taskRequest(t: Task, person: Person | undefined, positions: Position[], tweak: Tweak = {}): DraftRequest {
  return {
    channel: t.channel, purpose: `${t.action} (${t.kind})`, recipient: person ? recipientOf(person) : undefined,
    facts: [...positionFacts(positions.find((p) => p.id === t.pos), t.slot?.split("-")[1]), `Termin sprawy: ${t.due}`, `Dlaczego teraz: ${t.why}`],
    ...tweak,
  };
}

/** Nowa sprawa dostaje od razu szablon, a agent w tle podmienia go na dopasowany szkic. */
export function useAutoDraft() {
  const { updateTask } = useStore();
  return (id: string, req: DraftRequest) => {
    updateTask(id, { ai: "pending" });
    draft(req).then(
      (d) => updateTask(id, { message: d.text, check: d.check, ai: undefined }),
      () => updateTask(id, { ai: "error" }),
    );
  };
}
