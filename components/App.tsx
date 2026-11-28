"use client";

import { useEffect, useRef, useState } from "react";
import Nav, { MAIN } from "./Nav";
import Chat from "./Chat";
import PhoneQr from "./PhoneQr";
import Events from "./Events";
import People from "./People";
import PhoneStage from "./PhoneStage";
import Flow from "./Flow";
import SuccessionPlan from "./SuccessionPlan";
import Staff from "./Staff";
import Criteria from "./Criteria";
import Strategy from "./Strategy";
import Profile from "./Profile";
import Tasks from "./Tasks";
import Ocena from "./phone/Ocena";
import Student from "./phone/Student";
import Uczelnia from "./phone/Uczelnia";
import Zapis from "./phone/Zapis";
import { A, Router, useRoute } from "@/lib/router";
import { StoreProvider, useStore } from "@/lib/store";

const PANEL: Record<string, () => React.ReactElement> = { "/": SuccessionPlan, "/pracownicy": Staff, "/kandydaci": People, "/wydarzenia": Events, "/program": Flow, "/kryteria": Criteria, "/strategia": Strategy };
const PHONE: Record<string, () => React.ReactElement> = { "/zapis": Zapis, "/student": Student, "/ocena": Ocena, "/uczelnia": Uczelnia };

function Overlays() {
  const { toast, openProfile, showTasks, tasksOpen } = useStore();
  const tasksRef = useRef(tasksOpen);
  tasksRef.current = tasksOpen;
  const { path } = useRoute();
  // Zmiana zakładki albo Esc zamyka profil i listę spraw.
  useEffect(() => { openProfile(null); showTasks(false); }, [path]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => { if (e.key === "Escape") { if (tasksRef.current !== false) showTasks(false); else openProfile(null); } };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [openProfile, showTasks]);
  return (
    <>
      <Tasks />
      <Profile />
      {toast && <div className="toast" role="status">{toast}</div>}
    </>
  );
}

function PhoneToast() {
  const { toast } = useStore();
  return toast ? <div className="toast" role="status">{toast}</div> : null;
}

function View() {
  const { path } = useRoute();
  const Phone = PHONE[path];
  if (Phone) return <><PhoneStage><Phone key={path} /></PhoneStage><PhoneToast /></>;
  const Page = PANEL[path] ?? SuccessionPlan;
  return <Panel path={path} Page={Page} />;
}

/** Panel kadr. Na telefonie: granatowy pasek u góry i menu wysuwane z lewej (jak w aplikacji). */
function Panel({ path, Page }: { path: string; Page: () => React.ReactElement }) {
  const [menu, setMenu] = useState(false);
  const { openTasks, showTasks } = useStore();
  const title = MAIN.find(([h]) => h === path)?.[1] ?? "Plan sukcesji";
  useEffect(() => { setMenu(false); }, [path]);
  useEffect(() => {
    document.body.classList.toggle("menu-open", menu);
    const k = (e: KeyboardEvent) => { if (e.key === "Escape") setMenu(false); };
    window.addEventListener("keydown", k);
    return () => window.removeEventListener("keydown", k);
  }, [menu]);
  return (
    <div className="shell">
      <header className="mbar">
        <button className="mbar-btn" onClick={() => setMenu(true)} aria-label="Otwórz menu" aria-expanded={menu}>
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round"><path d="M4 7h16M4 12h16M4 17h10" /></svg>
        </button>
        <span className="mbar-t"><small>Zmiana Warty</small><b>{title}</b></span>
        <button className="mbar-btn" onClick={() => showTasks(null)} aria-label={`Sprawy do wysłania: ${openTasks.length}`}>
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><path d="M4 13l2.5-7h11L20 13" /><path d="M4 13v5a2 2 0 002 2h12a2 2 0 002-2v-5h-5a3 3 0 01-6 0H4z" /></svg>
          {openTasks.length > 0 && <span className="mbar-badge">{openTasks.length}</span>}
        </button>
      </header>
      {menu && <div className="side-bg" onClick={() => setMenu(false)} />}
      <aside className={`side${menu ? " open" : ""}`}>
        <A href="/" className="brand">
          <span className="mark">ZW</span>
          <span><b>Zmiana Warty</b><small>Cementownia Warta S.A.</small></span>
        </A>
        <Chat />
        <Nav />
        <PhoneQr />
      </aside>
      <main className="main"><Page key={path} /></main>
      <Overlays />
    </div>
  );
}

export default function App() {
  return <Router><StoreProvider><View /></StoreProvider></Router>;
}
