"use client";

import { createContext, useContext, useMemo, useState } from "react";
import { PEOPLE, POSITIONS, TASKS, type Person, type Task } from "./mock";

/** Stan prototypu w pamięci przeglądarki: zmiany widać we wszystkich zakładkach do odświeżenia strony. */
type Store = {
  people: Person[];
  updatePerson: (id: string, patch: Partial<Person>) => void;
  priority: Set<string>;
  togglePriority: (pos: string) => void;
  tasks: Task[];
  addTask: (t: Omit<Task, "id">) => void;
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
};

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

  const value = useMemo<Store>(() => ({
    people,
    updatePerson: (id, patch) => setPeople((ps) => ps.map((p) => (p.id === id ? { ...p, ...patch } : p))),
    priority,
    togglePriority: (pos) => setPriority((s) => { const n = new Set(s); if (n.has(pos)) n.delete(pos); else n.add(pos); return n; }),
    tasks,
    addTask: (t) => setTasks((ts) => [{ ...t, id: `t${Date.now()}` }, ...ts]),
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
  }), [people, priority, tasks, done, later, tasksOpen, toast, profile]);

  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function useStore(): Store {
  const s = useContext(Ctx);
  if (!s) throw new Error("Brak StoreProvider");
  return s;
}
