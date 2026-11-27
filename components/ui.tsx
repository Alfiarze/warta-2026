"use client";

import { useEffect, useState } from "react";
import { LEVEL, STEPS, YEARS, onStep, stay, stepOf, type Person, type Step } from "@/lib/mock";

export const initials = (n: string) => n.split(" ").map((w) => w[0]).join("").slice(0, 2);
export const zl = (n: number) => `${Math.round(n).toLocaleString("pl-PL")} zł`;
export const tys = (n: number) => `${Math.round(n / 1000).toLocaleString("pl-PL")} tys. zł`;

export function Avatar({ p, lg }: { p: Pick<Person, "name" | "step">; lg?: boolean }) {
  return <span className={`avatar${lg ? " lg" : ""}`} style={{ background: stepOf(p.step).color, color: onStep(p.step) }}>{initials(p.name)}</span>;
}

export function StepChip({ step }: { step: Step }) {
  const s = stepOf(step);
  return <span className="chip"><i style={{ background: s.color }} />{s.short}</span>;
}

export function StayChip({ km, home }: { km: number; home?: string }) {
  const s = stay(km);
  return <span className={`chip ${s.tone === "muted" ? "" : s.tone}`}>{home ? `${home} · ` : ""}{km} km · {s.label}</span>;
}

/** Mini ścieżka następcy: projekt → praktyka → stypendium → etat (etap „pula” to start). */
export function Path({ step }: { step: Step }) {
  const order = STEPS.slice(1);
  const at = STEPS.findIndex((s) => s.id === step);
  return (
    <div className="path">
      {order.map((s, i) => (
        <div key={s.id} className={i + 1 < at ? "done" : i + 1 === at ? "done cur" : undefined} style={{ ["--c" as string]: s.color }}>{s.short}</div>
      ))}
    </div>
  );
}

export function useToast(): [string | null, (m: string) => void] {
  const [msg, setMsg] = useState<string | null>(null);
  useEffect(() => {
    if (!msg) return;
    const t = setTimeout(() => setMsg(null), 3200);
    return () => clearTimeout(t);
  }, [msg]);
  return [msg, setMsg];
}

export function Toast({ msg }: { msg: string | null }) {
  return msg ? <div className="toast" role="status">{msg}</div> : null;
}

/** Wskaźnik etapu: 4 kropki (projekt, praktyka, stypendium, etat); pusta = kontakt w puli. */
export function Level({ step, label = true }: { step: Step; label?: boolean }) {
  const n = LEVEL[step];
  return (
    <span className="lvl" title={`${stepOf(step).name}: etap ${n} z 4`}>
      <span className="lvl-dots" aria-hidden="true">{[1, 2, 3, 4].map((i) => <i key={i} className={i <= n ? "on" : undefined} style={i <= n ? { background: STEPS[i].color } : undefined} />)}</span>
      {label && <span className="lvl-t">{n ? `${n}/4 · ${stepOf(step).short}` : "kontakt"}</span>}
    </span>
  );
}

/** Mini oś 2027–2034 z kropką w roku, w którym osoba kończy studia. */
export function ReadyAxis({ year }: { year: number }) {
  const y = Math.min(Math.max(year, YEARS[0]), YEARS[YEARS.length - 1]);
  const i = YEARS.indexOf(y);
  return (
    <span className="rax" title={`Gotowy do pracy: ${year}`}>
      <span className="rax-track">{YEARS.map((x, k) => <i key={x} className={k < i ? "past" : k === i ? "on" : undefined} />)}</span>
      <b>{year <= YEARS[0] ? `${YEARS[0]}` : year}</b>
    </span>
  );
}
