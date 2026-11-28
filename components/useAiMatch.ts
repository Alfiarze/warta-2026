"use client";

import { useEffect, useState } from "react";
import { aiKey, type AiResult } from "@/lib/criteria";
import type { Person, Position } from "@/lib/mock";
import { useStore } from "@/lib/store";

let readyCache: boolean | null = null;

/** Ocena przez AI: pyta serwer (Claude) o kryteria tekstowe; gdy serwera albo klucza brak, zostaje ocena regułami. */
export function useAiMatch() {
  const { aiScores, mergeAi, criteria, say } = useStore();
  const [ready, setReady] = useState<boolean | null>(readyCache);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (readyCache !== null) return;
    fetch("/api/match", { cache: "no-store" })
      .then((r) => (r.ok ? r.json() : { ready: false }))
      .then((j: { ready?: boolean }) => { readyCache = Boolean(j.ready); setReady(readyCache); })
      .catch(() => { readyCache = false; setReady(false); });
  }, []);

  const run = async (pos: Position, people: Person[]) => {
    if (!people.length || busy) return;
    setBusy(true);
    try {
      const r = await fetch("/api/match", {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          pos: { id: pos.id, name: pos.name, dept: pos.dept, fields: pos.fields }, criteria,
          people: people.slice(0, 8).map((p) => ({ id: p.id, name: p.name, field: p.field, school: p.school, year: p.year, club: p.club, notes: p.notes, last: p.last, history: p.history })),
        }),
      });
      const j = (await r.json()) as { results?: Record<string, AiResult>; error?: string };
      if (!r.ok || !j.results) { say(j.error ?? "AI niedostępne, zostaje ocena regułami"); return; }
      mergeAi(Object.fromEntries(Object.entries(j.results).map(([id, v]) => [aiKey(pos.id, id), v])));
      say(`AI oceniło ${Object.keys(j.results).length} kandydatów`);
    } catch {
      say("AI niedostępne, zostaje ocena regułami");
    } finally {
      setBusy(false);
    }
  };

  return { ready, busy, run, scores: aiScores };
}
