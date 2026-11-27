"use client";

import { useState } from "react";
import Positions from "./Positions";
import SuccessionPlan from "./SuccessionPlan";

/** Ekran główny: karty stanowisk na co dzień, oś lat do planowania. */
export default function Home() {
  const [view, setView] = useState<"karty" | "os">("karty");
  return (
    <>
      <div className="seg viewswitch" role="group" aria-label="Widok">
        <button className={view === "karty" ? "on" : undefined} onClick={() => setView("karty")}>Stanowiska</button>
        <button className={view === "os" ? "on" : undefined} onClick={() => setView("os")}>Oś lat (planowanie)</button>
      </div>
      {view === "karty" ? <Positions /> : <SuccessionPlan />}
    </>
  );
}
