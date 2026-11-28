"use client";

import { useEffect, useRef } from "react";
import Nav from "./Nav";
import Chat from "./Chat";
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
  return (
    <div className="shell">
      <aside className="side">
        <A href="/" className="brand">
          <span className="mark">ZW</span>
          <span><b>Zmiana Warty</b><small>Cementownia Warta S.A.</small></span>
        </A>
        <Chat />
        <Nav />
      </aside>
      <main className="main"><Page key={path} /></main>
      <Overlays />
    </div>
  );
}

export default function App() {
  return <Router><StoreProvider><View /></StoreProvider></Router>;
}
