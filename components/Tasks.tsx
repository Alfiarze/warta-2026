"use client";

import { useState } from "react";
import { POSITIONS } from "@/lib/mock";
import { useStore } from "@/lib/store";
import { Avatar } from "./ui";

/** Sprawy do załatwienia: jedna lista wiadomości, pogrupowana po stanowiskach, z której kadry wysyłają oferty. */
export default function Tasks() {
  const { tasksOpen, showTasks, openTasks, tasks, done, markDone, markLater, people, say, openProfile } = useStore();
  const [msgs, setMsgs] = useState<Record<string, string>>({});
  if (tasksOpen === false) return null;
  const only = typeof tasksOpen === "string" ? tasksOpen : null;
  const visible = tasks.filter((t) => (!only || t.pos === only) && (openTasks.includes(t) || done.has(t.id)));
  const groups = POSITIONS.map((p) => ({ p, list: visible.filter((t) => t.pos === p.id) })).filter((g) => g.list.length);
  const doneN = visible.filter((t) => done.has(t.id)).length;

  return (
    <>
      <div className="drawer-bg" onClick={() => showTasks(false)} />
      <aside className="drawer wide" aria-label="Sprawy">
        <div className="drawer-h">
          <div style={{ flex: 1, display: "flex", flexDirection: "column", gap: 4 }}>
            <span className="eyebrow">Sprawy{only ? ` · ${POSITIONS.find((p) => p.id === only)?.name}` : " · wszystkie stanowiska"}</span>
            <h2 className="title" style={{ fontSize: 22 }}>{visible.length - doneN} do wysłania</h2>
            <span className="sm muted">Każda sprawa zasila konkretne miejsce w planie. Wiadomość jest gotowa, wystarczy ją sprawdzić. Kontakt najwyżej raz w miesiącu.</span>
          </div>
          <button className="x" onClick={() => showTasks(false)} aria-label="Zamknij">×</button>
        </div>
        <div className="drawer-b">
          {only && <button className="link" style={{ alignSelf: "flex-start" }} onClick={() => showTasks(null)}>← Wszystkie stanowiska</button>}
          {groups.map(({ p, list }) => (
            <section key={p.id} className="stack" style={{ gap: 10 }}>
              <span className="eyebrow">{p.name}</span>
              {list.map((t) => {
                const person = people.find((x) => x.id === t.person);
                const isDone = done.has(t.id);
                return (
                  <article key={t.id} className={`box${isDone ? " faded" : ""}`}>
                    <div className="row">
                      <span className="chip info">{t.kind}</span>
                      {t.slot && <span className="chip">zasila: {t.slot.split("-")[1]}</span>}
                      <span className="spacer" />
                      <span className="xs muted">{t.due}</span>
                    </div>
                    {person ? (
                      <button className="who plain" onClick={() => openProfile(person.id)}>
                        <Avatar p={person} />
                        <div><b>{person.name}</b><span>{person.school} · {person.field}</span></div>
                      </button>
                    ) : <b className="sm">Zbigniew (elektryk UR), Elżbieta (laboratorium)</b>}
                    <span className="sm muted">{t.why}</span>
                    <label className="field">
                      {t.channel}: {t.action.toLowerCase()}
                      <textarea rows={4} value={msgs[t.id] ?? t.message} disabled={isDone} onChange={(e) => setMsgs({ ...msgs, [t.id]: e.target.value })} />
                    </label>
                    <div className="row">
                      {isDone ? <span className="chip ok">wysłano</span> : (
                        <>
                          <button className="btn small" onClick={() => { markDone(t.id); say(`Wysłano: ${t.action.toLowerCase()}`); }}>Wyślij {t.channel === "SMS" ? "SMS" : "e-mail"}</button>
                          <button className="btn small ghost" onClick={() => { markLater(t.id); say("Przypomnę za 2 tygodnie"); }}>Za 2 tygodnie</button>
                        </>
                      )}
                    </div>
                  </article>
                );
              })}
            </section>
          ))}
          {groups.length === 0 && <p className="sm muted">Nic do wysłania przy tym stanowisku.</p>}
        </div>
      </aside>
    </>
  );
}
