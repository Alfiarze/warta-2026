import type { Metadata, Viewport } from "next";
import { Inter } from "next/font/google";
import "./globals.css";

const inter = Inter({ subsets: ["latin", "latin-ext"], variable: "--font-inter" });

export const metadata: Metadata = {
  title: "Zmiana Warty",
  description: "Program następców Cementowni Warta: rekrutacja planowana wstecz od emerytury.",
  // PWA: na telefonie „Dodaj do ekranu głównego” otwiera aplikację bez paska przeglądarki.
  manifest: "/manifest.webmanifest",
  icons: { icon: [{ url: "/icons/icon-192.png", sizes: "192x192", type: "image/png" }], apple: "/icons/apple-touch-icon.png" },
  appleWebApp: { capable: true, title: "Zmiana Warty", statusBarStyle: "default" },
};

export const viewport: Viewport = { themeColor: "#04243e", width: "device-width", initialScale: 1, viewportFit: "cover" };

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="pl" className={inter.variable}>
      <body>{children}</body>
    </html>
  );
}
