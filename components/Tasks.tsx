"use client";

import { useState } from "react";
import { POSITIONS } from "@/lib/mock";
import { taskRequest } from "@/lib/ai";
import { useStore } from "@/lib/store";
import AiDraft from "./AiDraft";
import { Avatar } from "./ui";

/** Sprawy do załatwienia: jedna lista wiadomości, pogrupowana po stanowiskach, z której kadry wysyłają oferty. */
export default function Tasks() {
  const { tasksOpen, showTasks, openTasks, tasks, done, markDone, markLater, people, say, openProfile, profile, sendMsg, positions } = useStore();
  const [msgs, setMsgs] = useState<Record<string, string>>({});
  if (tasksOpen === false) return null;
  const only = typeof tasksOpen === "string" ? tasksOpen : null;
  const visible = tasks.filter((t) => (!only || t.pos === only) && (openTasks.includes(t) || done.has(t.id)));
  const groups = POSITIONS.map((p) => ({ p, list: visible.filter((t) => t.pos === p.id) })).filter((g) => g.list.length);
  const doneN = visible.filter((t) => done.has(t.id)).length;

  return (
    <>
      <div className="drawer-bg" onClick={() => showTasks(false)} style={{ zIndex: 55 }} />
      <aside className="drawer wide" aria-label="Sprawy" style={{ zIndex: 56 }}>
        <div className="drawer-h">
          <div style={{ flex: 1, display: "flex", flexDirection: "column", gap: 4 }}>
            <span className="eyebrow">Sprawy{only ? ` · ${POSITIONS.find((p) => p.id === only)?.name}` : " · wszystkie stanowiska"}</span>
            <h2 className="title" style={{ fontSize: 22 }}>{visible.length - doneN} do wysłania</h2>
            <span className="sm muted">Każda sprawa zasila konkretne miejsce w planie. Wiadomość jest gotowa, wystarczy ją sprawdzić. Kontakt najwyżej raz w miesiącu.</span>
          </div>
          <button className="x" onClick={() => showTasks(false)} aria-label="Zamknij">×</button>
        </div>
        <div className="drawer-b">
          <div className="row">
            <button className="link" onClick={() => showTasks(false)}>← Wróć{profile ? ` do profilu: ${people.find((x) => x.id === profile)?.name ?? ""}` : ""}</button>
            <span className="spacer" />
            {only && <button className="link" onClick={() => showTasks(null)}>Wszystkie stanowiska</button>}
          </div>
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
                      {t.ai === "pending" && <span className="chip info">AI pisze szkic…</span>}
                      {t.ai === "error" && <span className="chip" title="Serwis AI nie odpowiedział">szablon</span>}
                      <span className="spacer" />
                      <span className="xs muted">{t.due}</span>
                    </div>
                    {person ? (
                      <button className="who plain" onClick={() => { showTasks(false); openProfile(person.id); }}>
                        <Avatar p={person} />
                        <div><b>{person.name}</b><span>{person.school} · {person.field}</span></div>
                      </button>
                    ) : <b className="sm">Zbigniew (elektryk UR), Elżbieta (laboratorium)</b>}
                    <span className="sm muted">{t.why}</span>
                    <label className="field">
                      {t.channel}: {t.action.toLowerCase()}
                      <textarea rows={4} value={msgs[t.id] ?? t.message} disabled={isDone} onChange={(e) => setMsgs({ ...msgs, [t.id]: e.target.value })} />
                    </label>
                    {!isDone && (
                      <AiDraft value={msgs[t.id] ?? t.message} onChange={(text) => setMsgs((m) => ({ ...m, [t.id]: text }))} check={t.check}
                        disabled={t.ai === "pending"} request={(tw) => taskRequest(t, person, positions, tw)} />
                    )}
                    <div className="row">
                      {isDone ? <span className="chip ok">wysłano</span> : (
                        <>
                          <button className="btn small" onClick={() => { markDone(t.id); if (person) sendMsg(person.id, msgs[t.id] ?? t.message); say(`Wysłano: ${t.action.toLowerCase()} (${t.channel === "SMS" ? "SMS" : "e-mail"} i aplikacja)`); }}>Wyślij</button>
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
