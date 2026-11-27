"use client";

import { useState } from "react";
import { POSITIONS, fits } from "@/lib/mock";
import { useStore } from "@/lib/store";
import { Avatar } from "./ui";

/**
 * Program praktyk Warty: zakład publikuje miejsca (dział, termin, mistrz, stawka),
 * opiekunowie na uczelniach proponują swoich studentów, kadry tylko potwierdzają.
 */
export default function Practices({ uni }: { uni?: string }) {
  const { practices, people, decide, propose, say, openProfile } = useStore();
  const [pick, setPick] = useState<Record<string, string>>({});
  const places = practices.reduce((a, p) => a + p.places, 0);
  const confirmed = practices.reduce((a, p) => a + p.proposals.filter((q) => q.status === "confirmed").length, 0);
  const waiting = practices.reduce((a, p) => a + p.proposals.filter((q) => q.status === "proposed").length, 0);

  return (
    <section className="card">
      <div className="card-h">
        <div className="stack" style={{ gap: 2 }}>
          <h2 className="h2">Program praktyk 2027</h2>
          <span className="sm muted">Miejsca publikuje Warta, studentów proponuje opiekun na uczelni, kadry potwierdzają. Pierwszy odsiew robi uczelnia.</span>
        </div>
        <div className="row">
          <span className="chip">{places} miejsc</span>
          <span className="chip ok">{confirmed} przyjętych</span>
          <span className="chip warn">{waiting} propozycji do decyzji</span>
        </div>
      </div>
      <div style={{ overflowX: "auto" }}>
        <table className="people" style={{ minWidth: 900 }}>
          <thead><tr><th>Miejsce praktyki</th><th>Termin i stawka</th><th>Mistrz</th><th>Wolne</th><th>Propozycje uczelni</th></tr></thead>
          <tbody>
            {practices.map((pr) => {
              const pos = POSITIONS.find((p) => p.id === pr.pos);
              const conf = pr.proposals.filter((q) => q.status === "confirmed").length;
              const free = pr.places - conf;
              return (
                <tr key={pr.id}>
                  <td><b>{pr.title}</b><br /><span className="xs muted">zasila: {pos?.name.toLowerCase()}</span></td>
                  <td className="sm">{pr.when}<br /><span className="xs muted">{pr.pay.toLocaleString("pl-PL")} zł/mies.{pr.lodging ? " · nocleg" : ""}</span></td>
                  <td className="sm">{pr.mentor}</td>
                  <td><span className={`chip ${free ? "warn" : "ok"}`}>{free} z {pr.places}</span></td>
                  <td>
                    <div className="stack" style={{ gap: 6 }}>
                      {pr.proposals.filter((q) => q.status !== "rejected" && (!uni || q.uni === uni)).map((q) => {
                        const p = people.find((x) => x.id === q.person);
                        if (!p) return null;
                        return (
                          <div key={q.person} className="prop">
                            <button className="plain" onClick={() => openProfile(p.id)}><Avatar p={p} /></button>
                            <span className="cand-n"><b className="sm">{p.name}</b><span className="xs muted">{q.uni} · poleca: {q.by}{q.note ? ` · ${q.note}` : ""}</span></span>
                            {q.status === "confirmed" ? <span className="chip ok">przyjęty</span> : (
                              <>
                                <button className="btn small" disabled={!free} onClick={() => { decide(pr.id, p.id, "confirmed"); say(`${p.name}: przyjęty na praktykę`); }}>Przyjmij</button>
                                <button className="btn small ghost" onClick={() => { decide(pr.id, p.id, "rejected"); say(`${p.name}: odrzucono, uczelnia dostanie informację`); }}>Odrzuć</button>
                              </>
                            )}
                          </div>
                        );
                      })}
                      {!pr.proposals.some((q) => q.status !== "rejected") && <span className="xs muted">Czeka na propozycje uczelni.</span>}
                      {free > 0 && (() => {
                        const cand = people.filter((p) => pos && fits(p, pos) && (p.step === "pula" || p.step === "projekt") && !pr.proposals.some((q) => q.person === p.id) && (!uni || p.school === uni));
                        if (!cand.length) return null;
                        return (
                          <div className="row" style={{ flexWrap: "nowrap", gap: 6 }}>
                            <select className="inp" value={pick[pr.id] ?? ""} onChange={(e) => setPick({ ...pick, [pr.id]: e.target.value })} aria-label="Wybierz kogoś innego">
                              <option value="">Wybierz kogoś z bazy…</option>
                              {cand.map((p) => <option key={p.id} value={p.id}>{p.name} · {p.school} · {p.km} km</option>)}
                            </select>
                            <button className="btn small ghost" disabled={!pick[pr.id]} onClick={() => {
                              const p = people.find((x) => x.id === pick[pr.id])!;
                              propose(pr.id, { person: p.id, uni: p.school, by: "kadry Warty" }); decide(pr.id, p.id, "confirmed");
                              say(`${p.name}: przyjęty na praktykę`); setPick({ ...pick, [pr.id]: "" });
                            }}>Przyjmij</button>
                          </div>
                        );
                      })()}
                    </div>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </section>
  );
}
