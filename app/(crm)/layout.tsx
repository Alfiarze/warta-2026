import Link from "next/link";
import { connection } from "next/server";
import Nav from "@/components/Nav";
import { getPlaces } from "@/lib/data";

export default async function CrmLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  await connection();
  const places = getPlaces();
  return (
    <div className="app">
      {/* Podpowiedzi miejscowości dla pól „miejsce” w całym CRM */}
      <datalist id="miejsca">
        {places.map((p) => <option key={p.name} value={p.name} />)}
      </datalist>
      <aside className="side">
        <Link href="/" className="brand">
          <span className="brand-bar" aria-hidden="true" />
          <span>
            <span className="brand-name">Indeks Warty</span>
            <span className="brand-sub">Cementownia Warta S.A.</span>
          </span>
        </Link>
        <Nav />
        <div className="user">
          <div className="avatar" style={{ width: 36, height: 36, background: "var(--green)", color: "var(--ink)", fontSize: 14 }}>DK</div>
          <div>
            <b>Dominika</b>
            <span>Dział kadr · opiekun programu</span>
          </div>
        </div>
      </aside>
      <main className="main">{children}</main>
    </div>
  );
}
