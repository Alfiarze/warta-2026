"use client";

import { A, useRoute } from "@/lib/router";
import { IconCoins, IconGrid, IconInbox, IconPhone, IconQr, IconSchool, IconStar, IconUsers } from "./icons";

const MAIN = [
  ["/", "Plan sukcesji", IconGrid, 0],
  ["/tydzien", "Ten tydzień", IconInbox, 5],
  ["/nastepcy", "Następcy", IconUsers, 0],
  ["/program", "Program i koszty", IconCoins, 0],
] as const;

const EXTERNAL = [
  ["/zapis", "Zapis kodem QR", IconQr],
  ["/student", "Student", IconPhone],
  ["/ocena", "Opiekun praktyki", IconStar],
  ["/uczelnia", "Prowadzący na uczelni", IconSchool],
] as const;

export default function Nav() {
  const { path } = useRoute();
  return (
    <>
      <nav className="nav" aria-label="Panel kadr">
        <span className="nav-h">Kadry i Zarząd</span>
        {MAIN.map(([href, label, Icon, badge]) => (
          <A key={href} href={href} className={path === href ? "on" : undefined} aria-current={path === href ? "page" : undefined}>
            <Icon />{label}{badge ? <span className="badge">{badge}</span> : null}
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
