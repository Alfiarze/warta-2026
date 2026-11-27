"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

const ITEMS = [
  ["/", "Prognoza", "ile osób i kiedy"],
  ["/sciezka", "Ścieżka", "kto jest na którym etapie"],
  ["/wydarzenia", "Wydarzenia", "gdzie ich spotykamy"],
] as const;

export default function Nav() {
  const path = usePathname();
  return (
    <nav className="nav" aria-label="Menu główne">
      {ITEMS.map(([href, label, sub], i) => {
        const on = href === "/" ? path === "/" : path.startsWith(href) || (href === "/sciezka" && path.startsWith("/studenci"));
        return (
          <Link key={href} href={href} className={on ? "on" : undefined} aria-current={on ? "page" : undefined}>
            <span className="nav-n">{i + 1}</span>
            <span>
              <b>{label}</b>
              <small>{sub}</small>
            </span>
          </Link>
        );
      })}
    </nav>
  );
}
