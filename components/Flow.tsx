"use client";

import { useState } from "react";
import { LEVEL, POSITIONS, POS_SHORT, STEPS, UNIS, fits, type Person } from "@/lib/mock";
import { useStore } from "@/lib/store";
import PersonTile from "./PersonTile";
import Costs from "./Program";
import StepTabs from "./StepTabs";

const slotLabel = (slot?: string) => {
  if (!slot) return null;
  const [pos, year] = slot.split("-");
  return `${POS_SHORT[pos] ?? POSITIONS.find((p) => p.id === pos)?.name}, ${year}`;
};

/** Karta programu: ten sam wzór dla konkursu, praktyki, stypendium i etatu. */
function ProgramCard({ eyebrow, title, meta, cap, children }: {
  eyebrow: string; title: string; meta: [string, string][]; cap?: { used: number; total: number; label: string }; children: React.ReactNode;
}) {
  return (
    <article className="card pcardx">
      <header className="pcardx-h">
        <div className="stack" style={{ gap: 4, flex: 1, minWidth: 0 }}>
          <span className="eyebrow">{eyebrow}</span>
          <h3 className="h2">{title}</h3>
          <dl className="pmeta">{meta.map(([k, v]) => <div key={k}><dt>{k}</dt><dd>{v}</dd></div>)}</dl>
        </div>
        {cap && (
          <div className="capbox">
            <span className="xs muted">{cap.label}</span>
            <b>{cap.used} <span>z {cap.total}</span></b>
            <span className="capbar"><i style={{ width: `${Math.min(cap.used / Math.max(cap.total, 1), 1) * 100}%` }} /></span>
          </div>
        )}
      </header>
      <div className="pcardx-b">{children}</div>
    </article>
  );
}

function Part({ label, tone, children }: { label: string; tone?: "propsec"; children: React.ReactNode }) {
  return (
    <section className={`ppart${tone ? ` ${tone}` : ""}`}>
      <span className="eyebrow">{label}</span>
      <div className="stack" style={{ gap: 8 }}>{children}</div>
    </section>
  );
}

/**
 * Program: zarządzanie ścieżką. Kafelki uczelni filtrują, schodki etapów pokazują karty programu
 * (konkursy, praktyki, stypendium, etaty) z uczestnikami i propozycjami.
 */
export default function Flow() {
  const { people, practices, decide, updatePerson, say, priority } = useStore();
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
    { key: "2", n: 2, label: "Praktyka", count: confirmedN + at(2).length, sub: waiting ? `${waiting} propozycji czeka` : "praktyki 2027" },
    { key: "3", n: 3, label: "Stypendium", count: at(3).length, sub: canScholar.length ? `${canScholar.length} można przyznać` : "stypendyści" },
    { key: "4", n: 4, label: "Etat", count: at(4).length, sub: canHire.length ? `${canHire.length} gotowych` : "na etacie" },
  ];
  const show = (n: string) => stage === null || stage === n;

  return (
    <>
      <div className="head">
        <div>
          <span className="eyebrow">Program · od konkursu do etatu</span>
          <h1 className="title">Kto jest na którym etapie i co dalej</h1>
          <p className="lead">Kliknij uczelnię, żeby zawęzić. Każdy etap to karty programu: kto prowadzi, kto bierze udział i komu możesz dać kolejny krok.</p>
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
              const ps = people.filter((p) => p.school === key);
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
                </button>
              );
            })}
          </div>

          <StepTabs items={items} value={stage} onChange={setStage} all={{ label: "wszystkie etapy", count: items.reduce((a, i) => a + i.count, 0) }} />

          {show("1") && (
            <div className="stack" style={{ gap: 14 }}>
              {stage === null && <span className="eyebrow stage-title">1 · Projekt</span>}
              {Object.entries(UNIS).filter(([k]) => k !== "Liceum" && (!uni || uni === k)).map(([k, u]) => {
                const ps = people.filter((p) => p.school === k && p.step === "projekt");
                const pool = people.filter((p) => p.school === k && p.step === "pula");
                return (
                  <ProgramCard key={k} eyebrow={`Konkurs projektowy · ${k}`} title={u.contest}
                    meta={[["Uczelnia", u.name], ["Prowadzi", u.lead], ["Termin", u.when], ["Status", u.status]]}>
                    <Part label={`Uczestnicy · ${ps.length}`}>
                      {ps.map((p) => {
                        const fit = POSITIONS.filter((x) => fits(p, x)).map((x) => POS_SHORT[x.id]);
                        return <PersonTile key={p.id} p={p} meta={p.last} right={fit.length ? <span className="chip pos">{fit[0]}</span> : null} />;
                      })}
                      {!ps.length && <span className="sm muted">Nikt z tej uczelni nie jest jeszcze w konkursie.</span>}
                    </Part>
                    {pool.length > 0 && (
                      <Part label={`Można zaprosić do konkursu · ${pool.length}`}>
                        <span className="sm muted">{pool.map((p) => p.name).join(", ")}</span>
                      </Part>
                    )}
                  </ProgramCard>
                );
              })}
            </div>
          )}

          {show("2") && (
            <div className="stack" style={{ gap: 14 }}>
              {stage === null && <span className="eyebrow stage-title">2 · Praktyka</span>}
              {practices.map((pr) => {
                const pos = POSITIONS.find((x) => x.id === pr.pos)!;
                const confirmed = pr.proposals.filter((q) => q.status === "confirmed").map((q) => people.find((x) => x.id === q.person)!).filter((p) => p && inUni(p));
                const done2026 = people.filter((p) => p.step === "praktyka" && inUni(p) && (p.slot ? p.slot.startsWith(pr.pos + "-") : fits(p, pos)) && !confirmed.includes(p));
                const props = pr.proposals.filter((q) => q.status === "proposed" && (!uni || q.uni === uni));
                const used = pr.proposals.filter((q) => q.status === "confirmed").length;
                if (uni && !confirmed.length && !done2026.length && !props.length) return null;
                return (
                  <ProgramCard key={pr.id} eyebrow={`Płatna praktyka · ${pos.dept}`} title={pr.title}
                    meta={[["Mistrz", pr.mentor], ["Termin", pr.when], ["Stawka", `${pr.pay.toLocaleString("pl-PL")} zł/mies.`], ["Nocleg", pr.lodging ? "zapewniony" : "nie"]]}
                    cap={{ used, total: pr.places, label: "miejsca 2027" }}>
                    <Part label={`Uczestnicy · ${confirmed.length + done2026.length}`}>
                      {confirmed.map((p) => <PersonTile key={p.id} p={p} meta={`${p.school} · ${p.field}`} right={<span className="chip ok">przyjęty · lato 2027</span>} />)}
                      {done2026.map((p) => <PersonTile key={p.id} p={p} meta={`${p.school} · ${p.field}`} right={<span className="chip">ukończona 2026 · ocena {p.score ?? "–"}/5{p.hire ? " · „zatrudniłbym”" : ""}</span>} />)}
                      {!confirmed.length && !done2026.length && <span className="sm muted">Jeszcze nikt.</span>}
                    </Part>
                    {props.length > 0 && (
                      <Part label={`Propozycje uczelni · ${props.length}`} tone="propsec">
                        {props.map((q) => {
                          const p = people.find((x) => x.id === q.person);
                          if (!p) return null;
                          return (
                            <PersonTile key={q.person} p={p} meta={`${q.uni} · poleca ${q.by}${q.note ? ` · ${q.note}` : ""}`}
                              right={<>
                                <button className="btn small" disabled={used >= pr.places} onClick={() => { decide(pr.id, p.id, "confirmed"); say(`${p.name}: przyjęty na praktykę`); }}>Przyjmij</button>
                                <button className="btn small ghost" onClick={() => { decide(pr.id, p.id, "rejected"); say(`${p.name}: uczelnia dostanie informację`); }}>Odrzuć</button>
                              </>} />
                          );
                        })}
                      </Part>
                    )}
                  </ProgramCard>
                );
              })}
            </div>
          )}

          {show("3") && (
            <div className="stack" style={{ gap: 14 }}>
              {stage === null && <span className="eyebrow stage-title">3 · Stypendium</span>}
              <ProgramCard eyebrow="Stypendium z umową · rok akademicki 2027/28" title="Stypendium Warty dla najlepszych praktykantów"
                meta={[["Kwota", "1 500 zł/mies. (2 000 zł na stanowiskach priorytetowych)"], ["Umowa", "2 lata pracy po obronie"], ["Zwrot", "proporcjonalny, bez odsetek"], ["Decyzja", "dyrektor techniczny"]]}
                cap={{ used: at(3).length, total: 4, label: "stypendia na rok" }}>
                <Part label={`Stypendyści · ${at(3).length}`}>
                  {at(3).map((p) => {
                    const pos = p.slot ? POSITIONS.find((x) => p.slot!.startsWith(x.id + "-")) : undefined;
                    return <PersonTile key={p.id} p={p} meta={`${p.school} · dyplom ${p.grad}`} right={<span className="chip ok">{pos && priority.has(pos.id) ? "2 000" : "1 500"} zł · następca: {slotLabel(p.slot) ?? "–"}</span>} />;
                  })}
                  {!at(3).length && <span className="sm muted">Nikt nie ma jeszcze stypendium.</span>}
                </Part>
                <Part label={`Kandydaci do stypendium · po praktyce · ${canScholar.length}`} tone="propsec">
                  {canScholar.map((p) => <PersonTile key={p.id} p={p} meta={`${p.school} · ocena opiekuna ${p.score}/5${p.hire ? " · „zatrudniłbym”" : ""}`} right={<button className="btn small" onClick={() => move(p, "stypendium", "Przyznano stypendium")}>Przyznaj stypendium</button>} />)}
                  {!canScholar.length && <span className="sm muted">Nikt nie spełnia teraz warunków (praktyka i ocena co najmniej 4/5).</span>}
                </Part>
              </ProgramCard>
            </div>
          )}

          {show("4") && (
            <div className="stack" style={{ gap: 14 }}>
              {stage === null && <span className="eyebrow stage-title">4 · Etat</span>}
              <ProgramCard eyebrow="Etat i wdrożenie · 2027" title="Etaty po obronie dla stypendystów"
                meta={[["Wdrożenie", "12 mies. (9 po praktyce)"], ["Egzamin", "wewnętrzny, po roku"], ["Opiekun", "mistrz ze stanowiska"], ["Pensja", "wg siatki płac"]]}
                cap={{ used: at(4).length, total: at(4).length + canHire.length || 1, label: "zatrudnieni z gotowych" }}>
                <Part label={`Na etacie · ${at(4).length}`}>
                  {at(4).map((p) => <PersonTile key={p.id} p={p} meta={`${p.school} · ${slotLabel(p.slot) ?? "–"}`} right={<span className="chip ok">wdrożenie</span>} />)}
                  {!at(4).length && <span className="sm muted">Pierwsze etaty z programu: po obronach w 2027.</span>}
                </Part>
                <Part label={`Gotowi do etatu · ${canHire.length}`} tone="propsec">
                  {canHire.map((p) => <PersonTile key={p.id} p={p} meta={`${p.school} · dyplom ${p.grad} · następca: ${slotLabel(p.slot) ?? "–"}`} right={<button className="btn small" onClick={() => move(p, "etat", "Zatrudniony, start wdrożenia")}>Zatrudnij</button>} />)}
                  {!canHire.length && <span className="sm muted">Nikt nie jest jeszcze gotowy do etatu.</span>}
                </Part>
              </ProgramCard>
            </div>
          )}
        </>
      )}
    </>
  );
}
