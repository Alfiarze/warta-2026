"use client";

import { useState } from "react";
import { TASKS, personOf } from "@/lib/mock";
import { Avatar, StayChip, StepChip, Toast, useToast } from "./ui";

const KIND_CLASS: Record<string, string> = {
  "Wskazany przez uczelnię": "k1", "Napisał sam": "k2", "Gotowa na stypendium": "k3", Stygnie: "k4", "Mistrzowie na lato": "k5",
};

export default function Week() {
  const [done, setDone] = useState<Set<string>>(new Set());
  const [later, setLater] = useState<Set<string>>(new Set());
  const [msgs, setMsgs] = useState<Record<string, string>>(Object.fromEntries(TASKS.map((t) => [t.id, t.message])));
  const [toast, setToast] = useToast();
  const list = TASKS.filter((t) => !later.has(t.id));
  const n = done.size;

  return (
    <>
      <div className="head">
        <div>
          <span className="eyebrow">Ten tydzień · 25–29 listopada</span>
          <h1 className="title">5 spraw, ok. 15 minut</h1>
          <p className="lead">System sam wybiera osoby, z którymi warto się teraz odezwać, i przygotowuje wiadomość. Kontakt najwyżej raz w miesiącu, tylko z konkretem.</p>
        </div>
        <div style={{ width: 220 }} className="stack">
          <span className="sm muted">{n} z {TASKS.length} zrobione</span>
          <div className="progress"><i style={{ width: `${(n / TASKS.length) * 100}%` }} /></div>
        </div>
      </div>

      <div className="week">
        {list.map((t) => {
          const p = t.person ? personOf(t.person) : undefined;
          const isDone = done.has(t.id);
          return (
            <article key={t.id} className={`card task${isDone ? " done" : ""}`}>
              <div className="task-l">
                <span className={`kind ${KIND_CLASS[t.kind] ?? ""}`}>{t.kind}</span>
                {p ? (
                  <div className="who">
                    <Avatar p={p} />
                    <div><b>{p.name}</b><span>{p.school} · {p.field} · {p.year}</span></div>
                  </div>
                ) : (
                  <b style={{ fontSize: 15 }}>Zbigniew (elektryk UR), Elżbieta (laboratorium)</b>
                )}
                {p && <div className="row"><StepChip step={p.step} /><StayChip km={p.km} home={p.home} /></div>}
                <p className="sm" style={{ margin: 0, color: "var(--ink-2)" }}>{t.why}</p>
                <span className="chip info" style={{ alignSelf: "flex-start" }}>{t.action}</span>
              </div>
              <div className="task-r">
                <div className="row">
                  <span className="eyebrow">{t.channel}{p ? ` do: ${p.name.split(" ")[0]}` : ""}</span>
                  <span className="spacer" />
                  {isDone && <span className="chip ok">wysłano</span>}
                </div>
                <textarea value={msgs[t.id]} onChange={(e) => setMsgs({ ...msgs, [t.id]: e.target.value })} disabled={isDone} aria-label="Treść wiadomości" />
                <div className="row">
                  <button className="btn small" disabled={isDone} onClick={() => { setDone(new Set(done).add(t.id)); setToast(`Wysłano: ${t.action.toLowerCase()}`); }}>
                    Wyślij {t.channel === "SMS" ? "SMS" : "e-mail"}
                  </button>
                  {!isDone && <button className="btn small ghost" onClick={() => { setLater(new Set(later).add(t.id)); setToast("Przypomnę za 2 tygodnie"); }}>Za 2 tygodnie</button>}
                </div>
              </div>
            </article>
          );
        })}
        {list.length === 0 && <div className="card pad">Wszystko na ten tydzień zrobione.</div>}
      </div>
      <Toast msg={toast} />
    </>
  );
}
