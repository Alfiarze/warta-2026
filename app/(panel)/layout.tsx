import Link from "next/link";
import Nav from "@/components/Nav";

export default function PanelLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <div className="shell">
      <aside className="side">
        <Link href="/" className="brand">
          <span className="mark">ZW</span>
          <span><b>Zmiana Warty</b><small>Cementownia Warta S.A.</small></span>
        </Link>
        <Nav />
        <div className="side-foot">
          <span>Prototyp · dane przykładowe</span>
          <span>Dominika, kadry · właścicielka programu</span>
        </div>
      </aside>
      <main className="main">{children}</main>
    </div>
  );
}
