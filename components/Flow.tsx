"use client";

import { useState } from "react";
import { LEVEL, POSITIONS, STAGE4, STEPS, UNIS, fits, type Person } from "@/lib/mock";
import { useStore } from "@/lib/store";
import PersonTile from "./PersonTile";
import Practices from "./Practices";
import Costs from "./Program";
import StepTabs from "./StepTabs";
import { Avatar } from "./ui";

const slotLabel = (slot?: string) => {
  if (!slot) return null;
  const [pos, year] = slot.split("-");
  return `${POSITIONS.find((p) => p.id === pos)?.name}, ${year}`;
};

function Block({ title, sub, children }: { title: string; sub?: string; children: React.ReactNode }) {
  return (
    <div className="card">
      <div className="card-h"><div className="stack" style={{ gap: 2 }}><h3 className="h2">{title}</h3>{sub && <span className="sm muted">{sub}</span>}</div></div>
      <div className="flist">{children}</div>
    </div>
  );
}

/**
 * Program: zarządzanie całą ścieżką. Kafelki uczelni filtrują, schodki etapów pokazują, kto gdzie jest
 * i komu można dać kolejny krok. „Wszystkie etapy” pokazuje całą ścieżkę jeden etap pod drugim.
 */
export default function Flow() {
  const { people, practices, updatePerson, say, priority, openProfile } = useStore();
  const [uni, setUni] = useState("");
  const [stage, setStage] = useState<string | null>("2");
  const [page, setPage] = useState<"sciezka" | "koszty">("sciezka");
  const inUni = (p: Person) => !uni || p.school === uni;
  const at = (n: number) => people.filter((p) => LEVEL[p.step] === n && inUni(p));
  const confirmedN = practices.reduce((a, pr) => a + pr.proposals.filter((q) => q.status === "confirmed" && (!uni || q.uni === uni)).length, 0);
  const waiting = practices.reduce((a, pr) => a + pr.proposals.filter((q) => q.status === "proposed" && (!uni || q.uni === uni)).length, 0);
  const canScholar = at(2).filter((p) => (p.score ?? 0) >= 4 || p.hire);
  const canHire = at(3).filter((p) => p.grad <= 2027);

  const move = (p: Person, step: Person["step"], what: string) => {
    updatePerson(p.id, { step, last: what, lastWhen: "dziś", history: [["dziś", what], ...p.history] });
    say(`${p.name}: ${what.toLowerCase()}`);
  };

  const items = [
    { key: "1", n: 1, label: "Projekt", count: at(1).length, sub: "konkursy na uczelniach" },
    { key: "2", n: 2, label: "Praktyka", count: at(2).length + confirmedN, sub: waiting ? `${waiting} propozycji czeka` : "praktyki 2027" },
    { key: "3", n: 3, label: "Stypendium", count: at(3).length, sub: canScholar.length ? `${canScholar.length} można dać` : "stypendyści" },
    { key: "4", n: 4, label: "Etat", count: at(4).length, sub: canHire.length ? `${canHire.length} gotowych` : "na etacie" },
  ];
  const show = (n: string) => stage === null || stage === n;

  return (
    <>
      <div className="head">
        <div>
          <span className="eyebrow">Program · od konkursu do etatu</span>
          <h1 className="title">Kto jest na którym etapie i co dalej</h1>
          <p className="lead">Kliknij uczelnię, żeby zawęzić. Każdy etap pokazuje, kto na nim jest, co zrobił i komu możesz dać kolejny krok.</p>
        </div>
        <div className="seg" role="group" aria-label="Widok">
          <button className={page === "sciezka" ? "on" : undefined} onClick={() => setPage("sciezka")}>Ścieżka</button>
          <button className={page === "koszty" ? "on" : undefined} onClick={() => setPage("koszty")}>Koszty i KPI</button>
        </div>
      </div>

      {page === "koszty" ? <Costs /> : (
        <>
          <div className="row">
            <span className="eyebrow">Uczelnie</span>
            <button className={`unifilter${!uni ? " on" : ""}`} onClick={() => setUni("")}>{!uni ? "✓ " : ""}Wszystkie uczelnie · {people.length} osób</button>
            {uni && <span className="sm muted">Filtr: {UNIS[uni].name} · <button className="link" onClick={() => setUni("")}>wyczyść</button></span>}
          </div>
          <div className="unis small">
            {Object.entries(UNIS).map(([key, u]) => {
              const ps = people.filter((p) => p.school === key).sort((a, b) => a.km - b.km);
              const feeds = POSITIONS.filter((pos) => ps.some((p) => fits(p, pos)));
              const scholars = ps.filter((p) => p.step === "stypendium");
              return (
                <button key={key} className={`card uni${uni === key ? " on" : ""}${uni && uni !== key ? " dim" : ""}`} onClick={() => setUni(uni === key ? "" : key)} aria-pressed={uni === key}>
                  <div className="row"><span className="chip dark">{key}</span><span className="chip">{u.city}</span><span className="spacer" /><span className="chip info">{u.status}</span></div>
                  <h3 className="h2">{u.name}</h3>
                  <div className="box soft">
                    <span className="eyebrow">{key === "Liceum" ? "Spotkanie w szkole" : "Konkurs projektowy"} · {u.when}</span>
                    <b className="sm">{u.contest}</b>
                    <span className="xs muted">{key === "Liceum" ? `Organizacja: ${u.lead}` : `Najlepszych wskazuje: ${u.lead}`}</span>
                  </div>
                  <div className="funnel">
                    {STEPS.slice(0, 4).map((s) => {
                      const n = ps.filter((p) => p.step === s.id).length;
                      return <div key={s.id}><b style={{ color: n ? undefined : "var(--ink-3)" }}>{n}</b><span className="xs muted">{s.short}</span><i style={{ background: s.color, opacity: n ? 1 : 0.25 }} /></div>;
                    })}
                  </div>
                  <div className="row" style={{ gap: 4 }}>
                    {ps.slice(0, 8).map((p) => <span key={p.id} role="link" tabIndex={0} onClick={(e) => { e.stopPropagation(); openProfile(p.id); }} title={`${p.name} · ${p.home}, ${p.km} km`}><Avatar p={p} /></span>)}
                    {ps.length > 8 && <span className="xs muted">+{ps.length - 8}</span>}
                  </div>
                  <span className="xs muted">Zasila: {feeds.map((f) => f.name.toLowerCase()).join(", ") || "–"}</span>
                  {scholars.length > 0 && <span className="xs">Stypendia: {scholars.map((s) => s.name).join(", ")}</span>}
                </button>
              );
            })}
          </div>

          <StepTabs items={items} value={stage} onChange={setStage} all={{ label: "wszystkie etapy", count: items.reduce((a, i) => a + i.count, 0) }} />

          {show("1") && (
            <section className="stack" style={{ gap: 14 }}>
              {stage === null && <span className="eyebrow">1 · Projekt</span>}
              {Object.entries(UNIS).filter(([k]) => k !== "Liceum" && (!uni || uni === k)).map(([k, u]) => {
                const ps = people.filter((p) => p.school === k && p.step === "projekt");
                const pool = people.filter((p) => p.school === k && p.step === "pula");
                return (
                  <Block key={k} title={`${k}: ${u.contest}`} sub={`Konkurs projektowy · ${u.when} · najlepszych wskazuje ${u.lead}`}>
                    {ps.map((p) => {
                      const fit = POSITIONS.find((x) => fits(p, x) && practices.some((pr) => pr.pos === x.id));
                      return <PersonTile key={p.id} p={p} meta={p.last} right={fit ? <span className="chip">pasuje: praktyka {fit.name.split(" ")[0].toLowerCase()}</span> : null} />;
                    })}
                    {!ps.length && <span className="sm muted">Nikt z tej uczelni nie jest jeszcze na projekcie.</span>}
                    {pool.length > 0 && <span className="xs muted">W puli kontaktów z tej uczelni: {pool.length}. Zaproś ich do konkursu: {pool.map((p) => p.name.split(" ")[0]).join(", ")}.</span>}
                  </Block>
                );
              })}
            </section>
          )}

          {show("2") && (
            <section className="stack" style={{ gap: 14 }}>
              {stage === null && <span className="eyebrow">2 · Praktyka</span>}
              <Practices uni={uni || undefined} />
              <Block title={`Po praktyce · ${at(2).length}`} sub="Ocena opiekuna i decyzja o stypendium.">
                {at(2).map((p) => (
                  <PersonTile key={p.id} p={p} meta={`${p.school} · ${p.score ? `ocena ${p.score}/5` : "bez oceny"}${p.hire ? " · „zatrudniłbym”" : ""}`}
                    right={(p.score ?? 0) >= 4 || p.hire ? <button className="btn small" onClick={() => move(p, "stypendium", "Przyznano stypendium")}>Przyznaj stypendium</button> : <span className="xs muted">czeka na ocenę</span>} />
                ))}
                {!at(2).length && <span className="sm muted">Nikogo po praktyce.</span>}
              </Block>
            </section>
          )}

          {show("3") && (
            <section className="stack" style={{ gap: 14 }}>
              {stage === null && <span className="eyebrow">3 · Stypendium</span>}
              <Block title={`Stypendyści · ${at(3).length}`} sub="Umowa na 2 lata pracy, zwrot proporcjonalny, bez odsetek.">
                {at(3).map((p) => {
                  const pos = p.slot ? POSITIONS.find((x) => p.slot!.startsWith(x.id + "-")) : undefined;
                  return <PersonTile key={p.id} p={p} meta={`${pos && priority.has(pos.id) ? "2 000" : "1 500"} zł/mies. · ${slotLabel(p.slot) ?? "bez przypisanego miejsca"}`} />;
                })}
                {!at(3).length && <span className="sm muted">Nikt nie ma jeszcze stypendium.</span>}
              </Block>
              <Block title={`Komu możesz dać stypendium · ${canScholar.length}`} sub="Po praktyce z oceną co najmniej 4/5 albo „zatrudniłbym”.">
                {canScholar.map((p) => <PersonTile key={p.id} p={p} meta={`${p.school} · ocena ${p.score}/5${p.hire ? " · „zatrudniłbym”" : ""}`} right={<button className="btn small" onClick={() => move(p, "stypendium", "Przyznano stypendium")}>Przyznaj</button>} />)}
                {!canScholar.length && <span className="sm muted">Nikt nie spełnia teraz warunków.</span>}
              </Block>
            </section>
          )}

          {show("4") && (
            <section className="stack" style={{ gap: 14 }}>
              {stage === null && <span className="eyebrow">4 · Etat</span>}
              <Block title={`Gotowi do etatu · ${canHire.length}`} sub="Stypendyści, którzy bronią dyplomu w 2027. Praktyka skraca wdrożenie o 3 miesiące.">
                {canHire.map((p) => <PersonTile key={p.id} p={p} meta={`następca: ${slotLabel(p.slot) ?? "–"}`} right={<button className="btn small" onClick={() => move(p, "etat", "Zatrudniony, start wdrożenia")}>Zatrudnij</button>} />)}
                {!canHire.length && <span className="sm muted">Nikt nie jest jeszcze gotowy do etatu.</span>}
              </Block>
              <Block title={`Na etacie · ${at(4).length}`} sub="Rok wdrożenia z mistrzem i egzamin wewnętrzny.">
                {at(4).map((p) => <PersonTile key={p.id} p={p} meta={slotLabel(p.slot) ?? "–"} right={<span className="chip ok">wdrożenie</span>} />)}
                {!at(4).length && <span className="sm muted">Pierwsze etaty z programu: po obronach w 2027.</span>}
              </Block>
            </section>
          )}
        </>
      )}
    </>
  );
}
