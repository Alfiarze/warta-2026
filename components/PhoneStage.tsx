"use client";

import { A, useRoute } from "@/lib/router";
import QRCode from "qrcode";
import { useEffect, useState } from "react";

const VIEWS = [
  ["/zapis", "Zapis kodem QR", "Student skanuje kod na Święta w domu albo w konkursie. 20 sekund, tylko pełnoletni."],
  ["/student", "Student: moje oferty", "Droga do etatu z datami, oferty ze stawką, przyszłe stanowisko i mistrz. Bez numerów etapów i bez wyników."],
  ["/ocena", "Opiekun praktyki", "Link z SMS-a. Trzy pytania, w tym „Zatrudniłbyś?”. 10 sekund."],
  ["/uczelnia", "Opiekun na uczelni", "Pierwszy odsiew robi uczelnia: opiekun widzi wolne miejsca praktyk Warty, proponuje swoich studentów i wskazuje najlepszych z konkursu."],
] as const;

export default function PhoneStage({ children }: { children: React.ReactNode }) {
  const { path } = useRoute();
  const cur = VIEWS.find(([h]) => h === path) ?? VIEWS[0];
  const [qr, setQr] = useState("");
  useEffect(() => {
    QRCode.toDataURL(window.location.href.split("#")[0].startsWith("http") ? `${window.location.href.split("#")[0]}#/zapis` : "https://example.com/zapis", { margin: 1, width: 300, color: { dark: "#04243e", light: "#ffffff" } }).then(setQr);
  }, []);
  return (
    <div className="stage">
      <nav className="stage-mnav" aria-label="Widoki zewnętrzne">
        <A href="/" className="stage-back">← Panel kadr</A>
        {VIEWS.map(([h, l]) => <A key={h} href={h} className={h === path ? "on" : undefined}>{l.split(":")[0]}</A>)}
      </nav>
      <div className="stage-l">
        <A href="/" className="link">← Panel kadr</A>
        <span className="eyebrow">Widok zewnętrzny</span>
        <h1 className="title" style={{ fontSize: 26 }}>{cur[1]}</h1>
        <p className="lead">{cur[2]}</p>
        {path === "/zapis" && qr && (
          <div className="stack" style={{ gap: 8 }}>
            <div className="qr"><img src={qr} alt="Kod QR do zapisu" /></div>
            <span className="xs muted">Zeskanuj telefonem, żeby otworzyć zapis.</span>
          </div>
        )}
      </div>
      <div className="phone">
        <div className="screen">
          <span className="notch" aria-hidden="true" />
          <div className="screen-b">{children}</div>
        </div>
      </div>
      <nav className="stage-r" aria-label="Widoki zewnętrzne">
        {VIEWS.map(([h, l]) => <A key={h} href={h} className={h === path ? "on" : undefined}>{l}</A>)}
      </nav>
    </div>
  );
}
