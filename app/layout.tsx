import type { Metadata } from "next";
import { Merriweather, Open_Sans } from "next/font/google";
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
      <body>{children}</body>
    </html>
  );
}
