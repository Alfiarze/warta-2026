"use client";

import { useState } from "react";
import { draft, type DraftRequest, type Tweak } from "@/lib/ai";
import { useStore } from "@/lib/store";

const TWEAKS: [string, string][] = [
  ["Krócej", "Skróć o połowę, zostaw najważniejszy konkret i pytanie."],
  ["Cieplej", "Cieplej i bardziej osobiście, ale bez przesady."],
  ["Formalniej", "Bardziej formalnie i uprzejmie."],
];

/**
 * Pasek AI pod polem wiadomości: pisze szkic od zera albo poprawia to, co jest w polu.
 * `request` buduje zapytanie z kontekstu ekranu; wynik trafia do pola przez `onChange`, z możliwością cofnięcia.
 */
export default function AiDraft({ value, onChange, request, check, disabled }: {
  value: string; onChange: (text: string) => void; request: (tweak: Tweak) => DraftRequest; check?: string[]; disabled?: boolean;
}) {
  const { say } = useStore();
  const [busy, setBusy] = useState<string | null>(null);
  const [prev, setPrev] = useState<string | null>(null);
  const [notes, setNotes] = useState<string[] | null>(null);
  const empty = !value.trim();

  const run = async (label: string, tweak: Tweak) => {
    setBusy(label);
    try {
      const d = await draft(request(tweak));
      setPrev(value);
      setNotes(d.check);
      onChange(d.text);
    } catch (e) {
      say(e instanceof Error ? e.message : "AI niedostępne");
    } finally {
      setBusy(null);
    }
  };

  const shown = notes ?? check ?? [];
  return (
    <div className="ai-bar">
      <div className="row" style={{ gap: 6 }}>
        <button type="button" className="chip tpl ai" disabled={disabled || !!busy}
          onClick={() => run("main", empty ? {} : { current: value, instruction: "Zrób z tego gotową wiadomość: popraw język i ton, zachowaj sens i fakty." })}>
          {busy === "main" ? "AI pisze…" : empty ? "✦ Napisz z AI" : "✦ Popraw z AI"}
        </button>
        {!empty && TWEAKS.map(([k, instruction]) => (
          <button key={k} type="button" className="chip tpl" disabled={disabled || !!busy} onClick={() => run(k, { current: value, instruction })}>
            {busy === k ? "…" : k}
          </button>
        ))}
        {prev !== null && !busy && <button type="button" className="link" onClick={() => { onChange(prev); setPrev(null); setNotes(null); }}>Cofnij</button>}
      </div>
      {shown.length > 0 && <ul className="ai-check xs">{shown.map((c, i) => <li key={i}>{c}</li>)}</ul>}
    </div>
  );
}
