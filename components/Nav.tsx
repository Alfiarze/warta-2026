"use client";

import { A, useRoute } from "@/lib/router";
import { useStore } from "@/lib/store";
import { IconBadge, IconMegaphone, IconSliders, IconCoins, IconGrid, IconMap, IconPhone, IconQr, IconSchool, IconStar, IconUsers } from "./icons";

export const MAIN = [
  ["/", "Plan sukcesji", IconGrid],
  ["/pracownicy", "Aktualni pracownicy", IconBadge],
  ["/kandydaci", "Kandydaci", IconUsers],
  ["/program", "Program", IconCoins],
  ["/wydarzenia", "Wydarzenia i wyjazdy", IconMap],
  ["/kryteria", "Kryteria dopasowania", IconSliders],
  ["/strategia", "Strategia komunikacji", IconMegaphone],
] as const;

const EXTERNAL = [
  ["/zapis", "Zapis kodem QR", IconQr],
  ["/student", "Student", IconPhone],
  ["/ocena", "Opiekun praktyki", IconStar],
  ["/uczelnia", "Opiekun na uczelni", IconSchool],
] as const;

export default function Nav() {
  const { path } = useRoute();
  const { openTasks, showTasks } = useStore();
  return (
    <>
      <nav className="nav" aria-label="Panel kadr">
        <span className="nav-h">Kadry i Zarząd</span>
        {MAIN.map(([href, label, Icon]) => (
          <A key={href} href={href} className={path === href ? "on" : undefined} aria-current={path === href ? "page" : undefined}>
            <Icon />{label}{href === "/" && openTasks.length ? <span className="badge click" role="button" tabIndex={0} title="Pokaż sprawy do wysłania" aria-label={`Sprawy do wysłania: ${openTasks.length}`}
              onClick={(e) => { e.preventDefault(); e.stopPropagation(); showTasks(null); }}
              onKeyDown={(e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); e.stopPropagation(); showTasks(null); } }}>{openTasks.length}</span> : null}
          </A>
        ))}
      </nav>
      <nav className="nav" aria-label="Widoki zewnętrzne">
        <span className="nav-h">Widoki zewnętrzne</span>
        {EXTERNAL.map(([href, label, Icon]) => (
          <A key={href} href={href}><Icon />{label}</A>
        ))}
      </nav>
    </>
  );
}
