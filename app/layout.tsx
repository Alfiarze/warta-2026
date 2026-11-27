import type { Metadata } from "next";
import { Merriweather, Open_Sans } from "next/font/google";
import Link from "next/link";
import Nav from "@/components/Nav";
import "./globals.css";

const serif = Merriweather({ subsets: ["latin", "latin-ext"], weight: ["700", "900"], variable: "--font-serif" });
const sans = Open_Sans({ subsets: ["latin", "latin-ext"], variable: "--font-sans" });

export const metadata: Metadata = {
  title: "Indeks Warty",
  description: "CRM sygnałów od studentów – program „Powrót do Warty”",
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="pl" className={`${serif.variable} ${sans.variable}`}>
      <body>
        <div className="app">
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
      </body>
    </html>
  );
}
