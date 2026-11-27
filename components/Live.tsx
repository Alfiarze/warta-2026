"use client";

import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";

/** Odświeża panel co kilka sekund i pokazuje powiadomienie o nowym zapisie (np. z kodu QR na sali). */
export default function Live({ lastId, lastName }: { lastId: number; lastName: string }) {
  const router = useRouter();
  const prev = useRef(lastId);
  const [toast, setToast] = useState<string | null>(null);

  useEffect(() => {
    const t = setInterval(() => {
      if (document.visibilityState === "visible") router.refresh();
    }, 4000);
    return () => clearInterval(t);
  }, [router]);

  useEffect(() => {
    if (lastId > prev.current) {
      setToast(lastName);
      const t = setTimeout(() => setToast(null), 7000);
      prev.current = lastId;
      return () => clearTimeout(t);
    }
    prev.current = lastId;
  }, [lastId, lastName]);

  if (!toast) return null;
  return (
    <a className="toast" href={`/studenci/${lastId}`} role="status">
      <span className="toast-dot" aria-hidden="true" />
      <span>
        <b>Nowy zapis przez kod QR</b>
        <span>{toast} dołącza do programu</span>
      </span>
    </a>
  );
}
