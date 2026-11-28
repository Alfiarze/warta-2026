"use client";

import QRCode from "qrcode";
import { useEffect, useState } from "react";
import { createPortal } from "react-dom";

/** Duży kod QR do aplikacji: na prezentacji jury skanuje i klika na swoich telefonach. */
export default function PhoneQr() {
  const [open, setOpen] = useState(false);
  const [qr, setQr] = useState("");
  const [url, setUrl] = useState("");
  useEffect(() => {
    if (!open) return;
    const u = window.location.href.split("#")[0];
    setUrl(u);
    QRCode.toDataURL(u.startsWith("http") ? u : "https://example.com", { margin: 1, width: 560, color: { dark: "#04243e", light: "#ffffff" } }).then(setQr);
    const k = (e: KeyboardEvent) => { if (e.key === "Escape") setOpen(false); };
    window.addEventListener("keydown", k);
    return () => window.removeEventListener("keydown", k);
  }, [open]);
  return (
    <>
      <button className="qr-open" onClick={() => setOpen(true)}>
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round"><rect x="6" y="2.5" width="12" height="19" rx="3" /><path d="M10.5 18.5h3" /></svg>
        Otwórz na telefonie
      </button>
      {/* Portal do <body>: okno nie siedzi w stosie menu bocznego, więc zawsze jest nad wszystkim. */}
      {open && createPortal(
        <div className="qr-modal" role="dialog" aria-label="Kod QR do aplikacji" onClick={() => setOpen(false)}>
          <div className="qr-card" onClick={(e) => e.stopPropagation()}>
            <span className="eyebrow">Zmiana Warty na telefonie</span>
            <h2 className="title" style={{ fontSize: 26 }}>Zeskanuj i przeklikaj aplikację</h2>
            {qr && <img src={qr} alt="Kod QR do aplikacji Zmiana Warty" />}
            <span className="sm muted">Menu jest pod ikoną w lewym górnym rogu. „Dodaj do ekranu głównego” uruchamia aplikację jak zwykłą aplikację z telefonu.</span>
            <span className="xs muted qr-url">{url}</span>
            <button className="btn ghost" onClick={() => setOpen(false)}>Zamknij</button>
          </div>
        </div>,
        document.body,
      )}
    </>
  );
}
