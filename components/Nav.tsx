"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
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
  const path = usePathname();
  return (
    <>
      <nav className="nav" aria-label="Panel kadr">
        <span className="nav-h">Kadry i Zarząd</span>
        {MAIN.map(([href, label, Icon, badge]) => (
          <Link key={href} href={href} className={path === href ? "on" : undefined} aria-current={path === href ? "page" : undefined}>
            <Icon />{label}{badge ? <span className="badge">{badge}</span> : null}
          </Link>
        ))}
      </nav>
      <nav className="nav" aria-label="Widoki zewnętrzne">
        <span className="nav-h">Widoki zewnętrzne</span>
        {EXTERNAL.map(([href, label, Icon]) => (
          <Link key={href} href={href}><Icon />{label}</Link>
        ))}
      </nav>
    </>
  );
}
