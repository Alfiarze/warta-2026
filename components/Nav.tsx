"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

const ITEMS = [
  ["/", "Pulpit"],
  ["/studenci", "Studenci"],
  ["/sciezka", "Ścieżka"],
  ["/wydarzenia", "Sygnały i wydarzenia"],
  ["/planowanie", "Planowanie wyjazdów"],
  ["/uczelnie", "Uczelnie i zadania"],
  ["/stypendia", "Stypendia"],
  ["/raporty", "Raporty"],
] as const;

export default function Nav() {
  const path = usePathname();
  return (
    <nav className="nav" aria-label="Menu główne">
      {ITEMS.map(([href, label]) => {
        const on = href === "/" ? path === "/" : path.startsWith(href);
        return (
          <Link key={href} href={href} className={on ? "on" : undefined} aria-current={on ? "page" : undefined}>
            {label}
          </Link>
        );
      })}
    </nav>
  );
}
