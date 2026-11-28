import type { EventType } from "@/lib/mock";

/** Jeden sygnał: wynik wyszukiwania, który asystent uznał za okazję na wydarzenie. */
export type Signal = {
  id: string;
  url: string;
  source: string; // tytuł strony z wyszukiwarki
  snippet: string;
  query: string;
  foundAt: string; // ISO
  status: "new" | "planned" | "dismissed";
  title: string; // nazwa okazji, np. „Akademickie Targi Pracy PŁ”
  date: string | null; // YYYY-MM-DD, jeśli znana
  dateText: string; // termin słowami, np. „22 kwietnia 2027”
  city: string;
  type: EventType;
  score: number; // 1–5: jak bardzo warto
  why: string; // dlaczego to okazja dla Warty
  action: string; // co zrobić
  by: "ai" | "reguły";
};

export type Engine = "claude" | "openrouter" | "ddg";
export type ScoutEngine = Engine;

export type ScoutRun = { at: string; engine: Engine; queries: number; results: number; fresh: number; found: number; ai: boolean; error?: string };

export type ScoutState = { lastRun: ScoutRun | null; running: boolean; queries: string[]; signals: Signal[]; aiReady: boolean; engine: Engine; schedule: string };
