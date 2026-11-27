"use client";

import { useFormStatus } from "react-dom";

/** Przycisk z potwierdzeniem – do usuwania. */
export function ConfirmButton({ children, message, className }: { children: React.ReactNode; message: string; className?: string }) {
  const { pending } = useFormStatus();
  return (
    <button
      type="submit"
      className={className}
      disabled={pending}
      onClick={(e) => {
        if (!confirm(message)) e.preventDefault();
      }}
    >
      {children}
    </button>
  );
}

/** Przycisk wysyłki, wyłączany w trakcie zapisu. */
export function Submit({ children, className = "btn" }: { children: React.ReactNode; className?: string }) {
  const { pending } = useFormStatus();
  return (
    <button type="submit" className={className} disabled={pending} style={pending ? { opacity: 0.6 } : undefined}>
      {children}
    </button>
  );
}
