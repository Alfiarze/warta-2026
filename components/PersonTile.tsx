"use client";

import type { Person } from "@/lib/mock";
import { useStore } from "@/lib/store";
import { Avatar, Level } from "./ui";

/** Kafelek osoby: ten sam rozmiar i układ we wszystkich listach aplikacji. */
export default function PersonTile({ p, meta, right, vt, className = "" }: { p: Person; meta?: React.ReactNode; right?: React.ReactNode; vt?: boolean; className?: string }) {
  const { openProfile } = useStore();
  return (
    <div className={`ptile ${className}`} style={vt ? { viewTransitionName: `vt-${p.id}` } : undefined}>
      <button className="plain" onClick={() => openProfile(p.id)} aria-label={`Profil: ${p.name}`}><Avatar p={p} /></button>
      <span className="cand-n">
        <b className="sm">{p.name}</b>
        <span className="xs muted">{meta ?? `${p.school} · ${p.field} · ${p.home}, ${p.km} km`}</span>
      </span>
      <span className="ptile-r">{right}<Level step={p.step} label={false} /></span>
    </div>
  );
}
