"use client";

import { useCallback, useEffect, useState } from "react";
import { CITIES, EVENT_TYPES, PLANT, kmBetween, shortDate, type EventType } from "@/lib/mock";
import type { Engine, ScoutState, Signal } from "@/lib/scout/types";

export type PlanInit = { city: string; type: EventType; title?: string; date?: string; signal?: string };

/** Stan asystenta z serwera. null = jeszcze nie wiadomo, "off" = brak API (np. statyczny podgląd). */
export function useSignals() {
  const [s, setS] = useState<ScoutState | null | "off">(null);
  const load = useCallback(async () => {
    try {
      const r = await fetch("/api/signals", { cache: "no-store" });
      setS(r.ok ? await r.json() : "off");
    } catch { setS("off"); }
  }, []);
  useEffect(() => { load(); }, [load]);
  const running = s !== null && s !== "off" && s.running;
  useEffect(() => {
    if (!running) return;
    const t = setInterval(load, 4000);
    return () => clearInterval(t);
  }, [running, load]);
  const run = async () => { const r = await fetch("/api/signals", { method: "POST" }); if (r.ok) setS(await r.json()); else load(); };
  const mark = async (id: string, status: Signal["status"]) => {
    const r = await fetch("/api/signals", { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ id, status }) });
    if (r.ok) setS(await r.json());
  };
  return { state: s, run, mark, load };
}

/** Skąd asystent bierze wyniki (lib/scout/run.ts → engine). */
const ENGINE: Record<Engine, { name: string; lead: string }> = {
  claude: { name: "Claude", lead: "Claude przeszukuje sieć" },
  openrouter: { name: "OpenRouter", lead: "przeszukuje sieć przez OpenRouter" },
  ddg: { name: "DuckDuckGo", lead: "przeszukuje DuckDuckGo" },
};
const when = (iso: string) => new Date(iso).toLocaleString("pl-PL", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" });
const host = (u: string) => { try { return new URL(u).hostname.replace(/^www\./, ""); } catch { return u; } };

export default function Scout({ sig, onPlan }: { sig: ReturnType<typeof useSignals>; onPlan: (p: PlanInit) => void }) {
  const [tab, setTab] = useState<Signal["status"]>("new");
  const { state, run, mark, load } = sig;
  useEffect(() => { load(); }, [load]); // świeży stan przy każdym otwarciu zakładki

  if (state === null) return <section className="card pad"><p className="sm muted">Wczytuję sygnały…</p></section>;
  if (state === "off") return (
    <section className="card pad">
      <div className="box soft">
        <b className="sm">Asystent działa na serwerze aplikacji</b>
        <span className="sm">Codzienne wyszukiwanie potrzebuje serwera (<code>npm run dev</code> albo obraz Docker). W statycznym podglądzie tej zakładki nie da się uruchomić.</span>
      </div>
    </section>
  );

  const count = (st: Signal["status"]) => state.signals.filter((x) => x.status === st).length;
  const list = state.signals.filter((x) => x.status === tab);
  const last = state.lastRun;

  return (
    <div className="stack" style={{ gap: 14 }}>
      <section className="card pad scout-h">
        <div className="stack" style={{ gap: 6, flex: 1, minWidth: 260 }}>
          <span className="eyebrow">Asystent AI · {state.schedule}</span>
          <h2 className="h2">Sygnały: gdzie warto się pokazać</h2>
          <p className="sm muted" style={{ margin: 0, maxWidth: 680 }}>
            Codziennie {ENGINE[state.engine].lead}: targi pracy i dni kariery na uczelniach partnerskich, konkursy i hackathony,
            jarmarki i festyny w miastach, z których pochodzą kandydaci, targi edukacyjne w liceach. {state.aiReady ? "Odrzuca szum i zostawia konkretne okazje z datą, miastem i podpowiedzią, co zrobić." : null}
          </p>
          <span className="xs muted">
            {state.running ? "Szukam teraz… to trwa od jednej do kilku minut."
              : last ? <>Ostatnio: {when(last.at)} · {ENGINE[last.engine].name}, {last.queries} wyszukiwań · {last.fresh} nowych źródeł · <b>{last.found} {last.found === 1 ? "sygnał" : "sygnałów"}</b></>
                : "Jeszcze nie szukał."}
          </span>
          {last?.error && !state.running && <span className="xs" style={{ color: "var(--gap)" }}>{last.error}</span>}
        </div>
        <button className="btn" onClick={run} disabled={state.running}>{state.running ? <><span className="spin" />Szukam…</> : "Szukaj teraz"}</button>
      </section>

      {!state.aiReady && (
        <div className="box prio">
          <b className="sm">Tryb bez AI: DuckDuckGo i prosta reguła słów kluczowych</b>
          <span className="sm">Ustaw <code>OPENROUTER_API_KEY</code> w usłudze web (ten sam klucz co czat), uruchom serwis agentów z kluczem OpenRouter (<code>npm run agents</code>) albo ustaw <code>ANTHROPIC_API_KEY</code>, a asystent będzie szukał przez AI: odróżni przyszłe wydarzenie od relacji z zeszłego roku, wyciągnie datę i miasto, podpowie, co zrobić. DuckDuckGo potrafi odmawiać automatycznych zapytań.</span>
        </div>
      )}

      <section className="card">
        <div className="card-h">
          <div className="seg" role="group" aria-label="Status sygnałów">
            {([["new", "Nowe"], ["planned", "Zaplanowane"], ["dismissed", "Odrzucone"]] as const).map(([k, l]) => (
              <button key={k} className={tab === k ? "on" : undefined} onClick={() => setTab(k)}>{l} ({count(k)})</button>
            ))}
          </div>
        </div>
        {list.length === 0 ? (
          <p className="sm muted pad" style={{ margin: 0 }}>{tab === "new" ? (last ? "Brak nowych sygnałów. Asystent sprawdzi znowu jutro rano." : "Kliknij „Szukaj teraz”, żeby zobaczyć pierwsze sygnały.") : "Pusto."}</p>
        ) : (
          <div className="stack pad" style={{ gap: 8 }}>{list.map((x) => <SignalRow key={x.id} s={x} onPlan={onPlan} mark={mark} />)}</div>
        )}
      </section>

      <details className="card evpast">
        <summary><span className="h2">Czego szuka</span><span className="pc-n">{state.queries.length}</span><span className="xs muted">zapytania budowane z uczelni partnerskich, miast kandydatów i pory roku</span></summary>
        <ul className="scout-q">{state.queries.map((q) => <li key={q} className="sm">{q}</li>)}</ul>
      </details>
    </div>
  );
}

function SignalRow({ s, onPlan, mark }: { s: Signal; onPlan: (p: PlanInit) => void; mark: (id: string, st: Signal["status"]) => void }) {
  const t = EVENT_TYPES[s.type] ?? EVENT_TYPES.region;
  const c = CITIES[s.city];
  return (
    <div className="sigrow">
      <span className="datebox sm" style={{ background: t.color, color: t.ink }}>
        {s.date ? <><b>{s.date.slice(8)}</b><span>{shortDate(s.date).split(" ")[1]}</span></> : <b>?</b>}
      </span>
      <div className="stack" style={{ gap: 4, flex: 1, minWidth: 0 }}>
        <div className="row" style={{ gap: 8, flexWrap: "wrap" }}>
          <b>{s.title}</b>
          <span className={`chip ${s.score >= 4 ? "ok" : "info"}`} title="Jak bardzo warto (1–5)">trafność {s.score}/5</span>
          {s.by === "reguły" && <span className="chip warn">bez AI</span>}
        </div>
        <span className="xs muted">{t.label} · {s.city || "miasto do sprawdzenia"}{c ? `, ${kmBetween(c, PLANT)} km od zakładu` : ""} · {s.date ? shortDate(s.date, true) : s.dateText}</span>
        <span className="sm">{s.why}</span>
        <span className="sm"><b>Co zrobić:</b> {s.action}</span>
        <a className="link xs" href={s.url} target="_blank" rel="noreferrer">Źródło: {host(s.url)} ↗</a>
      </div>
      <div className="stack sig-a" style={{ gap: 6 }}>
        {s.status === "new" && <>
          <button className="btn small" onClick={() => onPlan({ city: s.city || "Wieluń", type: s.type, title: s.title, date: s.date ?? undefined, signal: s.id })}>Zaplanuj</button>
          <button className="btn small ghost" onClick={() => mark(s.id, "dismissed")}>Odrzuć</button>
        </>}
        {s.status === "planned" && <span className="chip ok">w kalendarzu</span>}
        {s.status !== "new" && <button className="btn small ghost" onClick={() => mark(s.id, "new")}>Przywróć</button>}
      </div>
    </div>
  );
}
