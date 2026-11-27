"use client";

import Nav from "./Nav";
import People from "./People";
import PhoneStage from "./PhoneStage";
import Program from "./Program";
import SuccessionPlan from "./SuccessionPlan";
import Week from "./Week";
import Ocena from "./phone/Ocena";
import Student from "./phone/Student";
import Uczelnia from "./phone/Uczelnia";
import Zapis from "./phone/Zapis";
import { A, Router, useRoute } from "@/lib/router";

const PANEL: Record<string, () => React.ReactElement> = { "/": SuccessionPlan, "/tydzien": Week, "/nastepcy": People, "/program": Program };
const PHONE: Record<string, () => React.ReactElement> = { "/zapis": Zapis, "/student": Student, "/ocena": Ocena, "/uczelnia": Uczelnia };

function View() {
  const { path } = useRoute();
  const Phone = PHONE[path];
  if (Phone) return <PhoneStage><Phone key={path} /></PhoneStage>;
  const Page = PANEL[path] ?? SuccessionPlan;
  return (
    <div className="shell">
      <aside className="side">
        <A href="/" className="brand">
          <span className="mark">ZW</span>
          <span><b>Zmiana Warty</b><small>Cementownia Warta S.A.</small></span>
        </A>
        <Nav />
        <div className="side-foot">
          <span>Prototyp · dane przykładowe</span>
          <span>Dominika, kadry · właścicielka programu</span>
        </div>
      </aside>
      <main className="main"><Page key={path} /></main>
    </div>
  );
}

export default function App() {
  return <Router><View /></Router>;
}
