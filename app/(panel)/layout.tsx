import Link from "next/link";
import Nav from "@/components/Nav";
import Live from "@/components/Live";
import { db } from "@/lib/db";

export default function PanelLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  const last = db().prepare("SELECT id, name FROM students ORDER BY id DESC LIMIT 1").get() as { id: number; name: string } | undefined;
  return (
    <div className="app">
      <aside className="side">
        <Link href="/" className="brand">
          <span className="brand-bar" aria-hidden="true" />
          <span>
            <span className="brand-name">Powrót do Warty</span>
            <span className="brand-sub">Cementownia Warta S.A.</span>
          </span>
        </Link>
        <Nav />
        <div className="side-cta">
          <a className="btn btn-lime" href="/kod" target="_blank" rel="noreferrer">Pokaż kod QR do zapisu</a>
          <a className="side-link" href="/zapis" target="_blank" rel="noreferrer">Podgląd: telefon studenta</a>
        </div>
        <div className="user">
          <div className="avatar" style={{ width: 36, height: 36, background: "var(--green)", color: "var(--ink)", fontSize: 14 }}>DK</div>
          <div>
            <b>Dominika</b>
            <span>Dział kadr · opiekun programu</span>
          </div>
        </div>
      </aside>
      <main className="main">{children}</main>
      <Live lastId={last?.id ?? 0} lastName={last?.name ?? ""} />
    </div>
  );
}
