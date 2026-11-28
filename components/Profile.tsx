"use client";

import { useState } from "react";
import { CITIES, POSITIONS, UNIS, fits, stay } from "@/lib/mock";
import { A } from "@/lib/router";
import { positionFacts, recipientOf, threadOf, type Tweak } from "@/lib/ai";
import { useStore } from "@/lib/store";
import AiDraft from "./AiDraft";
import { Avatar, Path, StayChip, StepChip } from "./ui";

const slotLabel = (slot?: string) => {
  if (!slot) return null;
  const [pos, year] = slot.split("-");
  return `${POSITIONS.find((p) => p.id === pos)?.name}, ${year}`;
};

/** Pełny profil osoby w szufladzie: fakty, edycja, notatki, ręczna zmiana kroku. */
export default function Profile() {
  const { profile, openProfile, people, updatePerson, tasks, done, say, showTasks, messages, sendMsg } = useStore();
  const [msg, setMsg] = useState("");
  const [edit, setEdit] = useState(false);
  const [note, setNote] = useState("");
  const p = people.find((x) => x.id === profile);
  if (!p) return null;
  const close = () => { openProfile(null); setEdit(false); };
  const fitsTo = POSITIONS.filter((pos) => fits(p, pos));
  const open = tasks.filter((t) => t.person === p.id && !done.has(t.id));
  const thread = messages.filter((m) => m.person === p.id);
  const first = p.name.split(" ")[0];
  const nextStep = p.step === "pula" ? "Zapraszamy do konkursu projektowego na Twojej uczelni" : p.step === "projekt" ? "Zapraszamy na płatną praktykę latem 2027 (5 200 zł brutto/mies.)" : p.step === "praktyka" ? "Po praktyce chcemy porozmawiać o stypendium Warty (1 500 zł/mies.)" : p.step === "stypendium" ? "Jak idzie praca dyplomowa? Możemy umówić konsultację z opiekunem z zakładu" : "Witamy w zespole! Plan wdrożenia z mistrzem czeka w kadrach";
  const templates: [string, string][] = [
    ["Kolejny krok", `Cześć ${first}! ${nextStep}. Odezwiesz się? Dominika, kadry Warty`],
    ["Przypomnienie", `Cześć ${first}, przypominamy o terminie zgłoszeń. Wystarczy odpisać tutaj. Dominika, kadry Warty`],
    ["Gratulacje", `Gratulacje, ${first}! Opiekun bardzo dobrze ocenił Twoją pracę. Dominika, kadry Warty`],
  ];
  const replying = thread.at(-1)?.from === "student";
  const [slotPos, slotYear] = p.slot?.split("-") ?? [];
  const aiRequest = (tw: Tweak) => ({
    channel: "aplikacja" as const,
    purpose: replying ? "Odpowiedź na ostatnią wiadomość studenta w aplikacji" : "Wiadomość w aplikacji: kolejny krok w programie",
    recipient: recipientOf(p),
    thread: threadOf(thread),
    facts: [
      ...positionFacts(POSITIONS.find((x) => x.id === slotPos), slotYear),
      `Proponowany kolejny krok: ${nextStep}`,
      ...open.map((t) => `Otwarta sprawa: ${t.action} (${t.due})`),
    ],
    ...tw,
  });

  return (
    <>
      <div className="drawer-bg" onClick={close} style={{ zIndex: 50 }} />
      <aside className="drawer" aria-label="Profil" style={{ zIndex: 51 }}>
        <div className="drawer-h">
          <Avatar p={p} lg />
          <div style={{ flex: 1, display: "flex", flexDirection: "column", gap: 2 }}>
            <h2 className="title" style={{ fontSize: 21 }}>{p.name}</h2>
            <span className="sm muted">{p.school} · {p.field} · {p.year} · dyplom {p.grad}</span>
          </div>
          <button className="x" onClick={close} aria-label="Zamknij">×</button>
        </div>
        <div className="drawer-b">
          <div className="row">
            <StepChip step={p.step} />
            <StayChip km={p.km} home={p.home} />
            {p.hire && <span className="chip ok">opiekun: „zatrudniłbym”</span>}
            {p.score && <span className="chip">ocena {p.score}/5</span>}
          </div>
          <Path step={p.step} />

          <div className="box soft">
            <span className="eyebrow">Następca na miejsce</span>
            <b className="sm">{slotLabel(p.slot) ?? "Jeszcze nieprzypisany."}</b>
            <span className="xs muted">Kierunkiem pasuje do: {fitsTo.map((x) => x.name.toLowerCase()).join(", ") || "żadnego stanowiska inżynierskiego"}.</span>
          </div>

          {open.length > 0 && (
            <button className="box gapbox" onClick={() => showTasks(open[0].pos)}>
              <span className="eyebrow" style={{ color: "var(--gap)" }}>{open.length} {open.length === 1 ? "otwarta sprawa" : "otwarte sprawy"}</span>
              <span className="sm">{open[0].action}: {open[0].due}</span>
            </button>
          )}

          <div className="box">
            <div className="row"><span className="eyebrow">Wiadomości w aplikacji</span><span className="spacer" /><span className="xs muted">student widzi je w telefonie</span></div>
            {thread.length > 0 && (
              <div className="thread">
                {thread.map((m) => <div key={m.id} className={`bubble ${m.from}`}><span>{m.text}</span><small>{m.from === "warta" ? "Warta" : p.name.split(" ")[0]} · {m.when}</small></div>)}
              </div>
            )}
            <div className="row" style={{ gap: 6 }}>
              {templates.map(([k, v]) => <button key={k} className="chip tpl" onClick={() => setMsg(v)}>{k}</button>)}
            </div>
            <form className="stack" style={{ gap: 8 }} onSubmit={(e) => { e.preventDefault(); if (!msg.trim()) return; sendMsg(p.id, msg.trim()); setMsg(""); say(`Wysłano do aplikacji: ${p.name}`); }}>
              <textarea className="inp msg-in" rows={3} value={msg} onChange={(e) => setMsg(e.target.value)} placeholder={`Napisz do ${first}… albo wpisz w skrócie, o co chodzi, i kliknij „Popraw z AI”`} aria-label="Treść wiadomości" />
              <AiDraft key={p.id} value={msg} onChange={setMsg} request={aiRequest} />
              <div className="row"><button className="btn small" disabled={!msg.trim()}>Wyślij do aplikacji</button>{p.id === "kacper" && <A href="/student" className="link">Zobacz w telefonie Kacpra →</A>}</div>
            </form>
          </div>

          <div className="box">
            <div className="row"><span className="eyebrow">Dane</span><span className="spacer" /><button className="link" onClick={() => setEdit(!edit)}>{edit ? "Gotowe" : "Edytuj"}</button></div>
            {edit ? (
              <div className="form2">
                <label className="field">Imię i nazwisko<input value={p.name} onChange={(e) => updatePerson(p.id, { name: e.target.value })} /></label>
                <label className="field">Uczelnia
                  <select value={p.school} onChange={(e) => updatePerson(p.id, { school: e.target.value })}>{Object.keys(UNIS).map((u) => <option key={u}>{u}</option>)}</select>
                </label>
                <label className="field">Kierunek<input value={p.field} onChange={(e) => updatePerson(p.id, { field: e.target.value })} /></label>
                <label className="field">Rok dyplomu<input type="number" value={p.grad} onChange={(e) => updatePerson(p.id, { grad: +e.target.value })} /></label>
                <label className="field">Miejscowość rodzinna
                  <select value={p.home} onChange={(e) => updatePerson(p.id, { home: e.target.value })}>{Object.keys(CITIES).map((c) => <option key={c}>{c}</option>)}</select>
                </label>
                <label className="field">Dojazd do zakładu (km)<input type="number" value={p.km} onChange={(e) => updatePerson(p.id, { km: +e.target.value })} /></label>
                <label className="field" style={{ gridColumn: "1 / -1" }}>E-mail<input type="email" value={p.email ?? ""} onChange={(e) => updatePerson(p.id, { email: e.target.value })} /></label>
              </div>
            ) : (
              <dl className="facts">
                <dt>Skąd</dt><dd>{p.home}, {p.km} km do zakładu ({stay(p.km).label})</dd>
                <dt>Uczelnia</dt><dd>{UNIS[p.school]?.name ?? p.school}</dd>
                <dt>Dyplom</dt><dd>{p.grad}</dd>
                <dt>E-mail</dt><dd>{p.email || "–"}</dd>
              </dl>
            )}
          </div>

          <div className="box">
            <span className="eyebrow">Notatki</span>
            {(p.notes ?? []).map((n, i) => <span key={i} className="sm note-li">{n}</span>)}
            <form className="row" onSubmit={(e) => { e.preventDefault(); if (!note.trim()) return; updatePerson(p.id, { notes: [note.trim(), ...(p.notes ?? [])] }); setNote(""); }}>
              <input className="inp" value={note} onChange={(e) => setNote(e.target.value)} placeholder="np. po rozmowie: chce wrócić na lato" aria-label="Nowa notatka" />
              <button className="btn small">Dodaj</button>
            </form>
          </div>

          <div className="stack" style={{ gap: 6 }}>
            <span className="eyebrow">Historia</span>
            <div className="hist">{p.history.map(([d, t], i) => <div key={i}><span className="muted">{d}</span><span>{t}</span></div>)}</div>
          </div>
        </div>
      </aside>
    </>
  );
}
