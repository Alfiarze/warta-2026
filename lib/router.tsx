"use client";

import { createContext, useContext, useEffect, useState } from "react";

/** Prosty router na hashu (#/tydzien): prototyp działa jako jeden plik HTML, także poza serwerem. */
const Ctx = createContext<{ path: string; go: (p: string) => void }>({ path: "/", go: () => {} });

const read = () => (typeof window === "undefined" ? "/" : window.location.hash.replace(/^#/, "") || "/");

export function Router({ children }: { children: React.ReactNode }) {
  const [path, setPath] = useState("/");
  useEffect(() => {
    const on = () => { setPath(read()); window.scrollTo(0, 0); };
    on();
    window.addEventListener("hashchange", on);
    return () => window.removeEventListener("hashchange", on);
  }, []);
  return <Ctx.Provider value={{ path, go: (p) => { window.location.hash = p; } }}>{children}</Ctx.Provider>;
}

export const useRoute = () => useContext(Ctx);

export function A({ href, ...rest }: React.AnchorHTMLAttributes<HTMLAnchorElement> & { href: string }) {
  return <a href={`#${href}`} {...rest} />;
}
