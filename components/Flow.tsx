"use client";

import { useState } from "react";
import { LEVEL, POSITIONS, STAGE4, UNIS, fits, type Person } from "@/lib/mock";
import { useStore } from "@/lib/store";
import Practices from "./Practices";
import Costs from "./Program";
import { Avatar, Level, StayChip } from "./ui";

type Tab = 1 | 2 | 3 | 4 | "koszty";

const slotLabel = (slot?: string) => {
  if (!slot) return null;
  const [pos, year] = slot.split("-");
  return `${POSITIONS.find((p) => p.id === pos)?.name}, ${year}`;
};

function Row({ p, info, action }: { p: Person; info?: React.ReactNode; action?: React.ReactNode }) {
  const { openProfile } = useStore();
  return (
    <div className="frow">
      <button className="plain" onClick={() => openProfile(p.id)}><Avatar p={p} /></button>
      <span className="cand-n"><b className="sm">{p.name}</b><span className="xs muted">{p.school} · {p.field} · dyplom {p.grad}</span></span>
      <StayChip km={p.km} home={p.home} />
      <span className="frow-info sm">{info}</span>
      <span className="frow-act">{action}</span>
    </div>
  );
}

/**
 * Program: zarządzanie całą ścieżką. Kafelki uczelni filtrują, 4 etapy pokazują, kto gdzie jest
 * i komu można dać kolejny krok. Koszty i KPI w ostatniej zakładce.
 */
export default function Flow() {
  const { people, practices, updatePerson, say, priority } = useStore();
  const [uni, setUni] = useState("");
  const [tab, setTab] = useState<Tab>(2);
  const inUni = (p: Person) => !uni || p.school === uni;
  const at = (n: number) => people.filter((p) => LEVEL[p.step] === n && inUni(p));
  const onPractice = practices.flatMap((pr) => pr.proposals.filter((q) => q.status === "confirmed").map((q) => ({ pr, p: people.find((x) => x.id === q.person)! }))).filter((x) => x.p && inUni(x.p));
  const waiting = practices.reduce((a, pr) => a + pr.proposals.filter((q) => q.status === "proposed" && (!uni || q.uni === uni)).length, 0);
  const canScholar = at(2).filter((p) => (p.score ?? 0) >= 4 || p.hire);
  const canHire = at(3).filter((p) => p.grad <= 2027);

  const move = (p: Person, step: Person["step"], what: string) => {
    updatePerson(p.id, { step, last: what, lastWhen: "dziś", history: [["dziś", what], ...p.history] });
    say(`${p.name}: ${what.toLowerCase()}`);
  };

  const counts: Record<1 | 2 | 3 | 4, [number, string]> = {
    1: [at(1).length, "na projektach"],
    2: [at(2).length + onPractice.length, waiting ? `${waiting} propozycji czeka` : "na praktykach"],
    3: [at(3).length, canScholar.length ? `${canScholar.length} można dać` : "stypendystów"],
    4: [at(4).length, canHire.length ? `${canHire.length} gotowych` : "na etacie"],
  };

  return (
    <>
      <div className="head">
        <div>
          <span className="eyebrow">Program · od konkursu do etatu</span>
          <h1 className="title">Kto jest na którym etapie i co dalej</h1>
          <p className="lead">Wybierz uczelnię albo zostaw wszystkie. Każdy etap pokazuje, kto na nim jest, co zrobił i komu możesz dać kolejny krok.</p>
        </div>
      </div>

      <div className="unitiles">
        <button className={`unitile${!uni ? " on" : ""}`} onClick={() => setUni("")}>
          <span className="row"><span className="chip dark">Wszystkie</span></span>
          <b>Wszystkie uczelnie</b>
          <span className="xs muted">{people.length} osób w programie</span>
          <span className="mini4">{STAGE4.map((s) => <span key={s.n}><b>{people.filter((p) => LEVEL[p.step] === s.n).length}</b><i>{s.name}</i></span>)}</span>
        </button>
        {Object.entries(UNIS).map(([k, u]) => {
          const ps = people.filter((p) => p.school === k);
          return (
            <button key={k} className={`unitile${uni === k ? " on" : ""}`} onClick={() => setUni(uni === k ? "" : k)}>
              <span className="row"><span className="chip dark">{k}</span><span className="chip">{u.city}</span></span>
              <b>{u.name}</b>
              <span className="xs muted">{k === "Liceum" ? "Spotkanie" : "Konkurs"}: {u.contest}</span>
              <span className="mini4">{STAGE4.map((s) => <span key={s.n}><b>{ps.filter((p) => LEVEL[p.step] === s.n).length}</b><i>{s.name}</i></span>)}</span>
            </button>
          );
        })}
      </div>

      <div className="flowtabs" role="tablist" aria-label="Etap programu">
        {STAGE4.map((s, i) => (
          <button key={s.n} role="tab" aria-selected={tab === s.n} className={`ftab${tab === s.n ? " on" : ""}`} onClick={() => setTab(s.n as Tab)}>
            <span className="ftab-n">{s.n}</span>
            <span className="cand-n"><b>{s.name}</b><span className="xs">{counts[s.n as 1][1]}</span></span>
            <span className="ftab-c">{counts[s.n as 1][0]}</span>
            {i < 3 && <span className="ftab-arrow" aria-hidden="true">→</span>}
          </button>
        ))}
        <button role="tab" aria-selected={tab === "koszty"} className={`ftab cost${tab === "koszty" ? " on" : ""}`} onClick={() => setTab("koszty")}>
          <span className="cand-n"><b>Koszty i KPI</b><span className="xs">ok. 302 tys. zł / rok</span></span>
        </button>
      </div>

      {tab === 1 && (
        <section className="stack" style={{ gap: 14 }}>
          {Object.entries(UNIS).filter(([k]) => k !== "Liceum" && (!uni || uni === k)).map(([k, u]) => {
            const ps = people.filter((p) => p.school === k && p.step === "projekt");
            const pool = people.filter((p) => p.school === k && p.step === "pula");
            return (
              <div key={k} className="card">
                <div className="card-h">
                  <div className="stack" style={{ gap: 2 }}><span className="eyebrow">{k} · konkurs projektowy · {u.when}</span><h3 className="h2">{u.contest}</h3><span className="sm muted">Najlepszych wskazuje: {u.lead}</span></div>
                  <span className="chip info">{u.status}</span>
                </div>
                <div className="flist">
                  {ps.map((p) => {
                    const fit = POSITIONS.find((x) => fits(p, x) && practices.some((pr) => pr.pos === x.id));
                    return <Row key={p.id} p={p} info={p.last} action={fit ? <span className="chip">pasuje: praktyka {fit.name.split(" ")[0].toLowerCase()}</span> : null} />;
                  })}
                  {!ps.length && <span className="sm muted">Nikt z tej uczelni nie jest jeszcze na projekcie.</span>}
                  {pool.length > 0 && <span className="xs muted">W puli kontaktów z tej uczelni: {pool.length}. Zaproś ich do konkursu: {pool.map((p) => p.name.split(" ")[0]).join(", ")}.</span>}
                </div>
              </div>
            );
          })}
        </section>
      )}

      {tab === 2 && (
        <section className="stack" style={{ gap: 14 }}>
          <Practices uni={uni || undefined} />
          <div className="card">
            <div className="card-h"><div className="stack" style={{ gap: 2 }}><h3 className="h2">Po praktyce · {at(2).length}</h3><span className="sm muted">Ocena opiekuna i decyzja o stypendium.</span></div></div>
            <div className="flist">
              {at(2).map((p) => (
                <Row key={p.id} p={p} info={<>{p.score ? `ocena ${p.score}/5` : "bez oceny"}{p.hire ? " · „zatrudniłbym”" : ""}</>}
                  action={(p.score ?? 0) >= 4 || p.hire ? <button className="btn small" onClick={() => move(p, "stypendium", "Przyznano stypendium")}>Przyznaj stypendium</button> : <span className="xs muted">czeka na ocenę</span>} />
              ))}
              {!at(2).length && <span className="sm muted">Nikogo po praktyce.</span>}
            </div>
          </div>
        </section>
      )}

      {tab === 3 && (
        <section className="stack" style={{ gap: 14 }}>
          <div className="card">
            <div className="card-h"><div className="stack" style={{ gap: 2 }}><h3 className="h2">Stypendyści · {at(3).length}</h3><span className="sm muted">Umowa na 2 lata pracy, zwrot proporcjonalny, bez odsetek.</span></div></div>
            <div className="flist">
              {at(3).map((p) => {
                const pos = p.slot ? POSITIONS.find((x) => p.slot!.startsWith(x.id + "-")) : undefined;
                return <Row key={p.id} p={p} info={<>{pos && priority.has(pos.id) ? "2 000" : "1 500"} zł/mies. · {slotLabel(p.slot) ?? "bez przypisanego miejsca"}</>} action={<Level step={p.step} label={false} />} />;
              })}
              {!at(3).length && <span className="sm muted">Nikt nie ma jeszcze stypendium.</span>}
            </div>
          </div>
          <div className="card">
            <div className="card-h"><div className="stack" style={{ gap: 2 }}><h3 className="h2">Komu możesz dać stypendium · {canScholar.length}</h3><span className="sm muted">Po praktyce z oceną co najmniej 4/5 albo „zatrudniłbym”.</span></div></div>
            <div className="flist">
              {canScholar.map((p) => <Row key={p.id} p={p} info={<>ocena {p.score}/5{p.hire ? " · „zatrudniłbym”" : ""}</>} action={<button className="btn small" onClick={() => move(p, "stypendium", "Przyznano stypendium")}>Przyznaj</button>} />)}
              {!canScholar.length && <span className="sm muted">Nikt nie spełnia teraz warunków.</span>}
            </div>
          </div>
        </section>
      )}

      {tab === 4 && (
        <section className="stack" style={{ gap: 14 }}>
          <div className="card">
            <div className="card-h"><div className="stack" style={{ gap: 2 }}><h3 className="h2">Gotowi do etatu · {canHire.length}</h3><span className="sm muted">Stypendyści, którzy bronią dyplomu w 2027. Praktyka skraca wdrożenie o 3 miesiące.</span></div></div>
            <div className="flist">
              {canHire.map((p) => <Row key={p.id} p={p} info={<>następca: {slotLabel(p.slot) ?? "–"}</>} action={<button className="btn small" onClick={() => move(p, "etat", "Zatrudniony, start wdrożenia")}>Zatrudnij</button>} />)}
              {!canHire.length && <span className="sm muted">Nikt nie jest jeszcze gotowy do etatu.</span>}
            </div>
          </div>
          <div className="card">
            <div className="card-h"><div className="stack" style={{ gap: 2 }}><h3 className="h2">Na etacie · {at(4).length}</h3><span className="sm muted">Rok wdrożenia z mistrzem i egzamin wewnętrzny.</span></div></div>
            <div className="flist">
              {at(4).map((p) => <Row key={p.id} p={p} info={<>{slotLabel(p.slot) ?? "–"}</>} action={<span className="chip ok">wdrożenie</span>} />)}
              {!at(4).length && <span className="sm muted">Pierwsze etaty z programu: po obronach w 2027.</span>}
            </div>
          </div>
        </section>
      )}

      {tab === "koszty" && <Costs />}
    </>
  );
}
