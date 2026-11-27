"use client";

import { useState } from "react";
import { LEVEL, POSITIONS, POS_SHORT, STEPS, UNIS, fits, type Person, type Step } from "@/lib/mock";
import { RULES } from "@/lib/rules";
import { useStore } from "@/lib/store";
import { IcBed, IcCal, IcCheck, IcCoin, IcDoc, IcFlag, IcGift, IcPlus, IcUni, IcUser, IcX, STAGE_ICON } from "./icons";
import Costs from "./Program";
import Rules from "./Rules";
import StepTabs from "./StepTabs";
import { Avatar } from "./ui";

type Stage4 = Exclude<Step, "pula">;
const TONE = (s: Stage4) => STEPS.find((x) => x.id === s)!.color;

const slotLabel = (slot?: string) => {
  if (!slot) return null;
  const [pos, year] = slot.split("-");
  return `${POS_SHORT[pos] ?? POSITIONS.find((p) => p.id === pos)?.name}, ${year}`;
};

/** Miejsca jako kwadraty: zajęte (zielone), czekające propozycje (żółte), wolne (puste). */
function Seats({ used, total, pending = 0, label }: { used: number; total: number; pending?: number; label: string }) {
  return (
    <div className="seats" aria-label={`${label}: ${used} z ${total}`}>
      <span className="seats-row">
        {Array.from({ length: total }, (_, i) => <i key={i} className={i < used ? "on" : i < used + pending ? "pend" : ""} />)}
      </span>
      <span className="xs"><b>{used} z {total}</b> {label}</span>
    </div>
  );
}

type Meta = [React.FC, string, string];

/** Karta programu: ten sam wzór dla konkursu, praktyki, stypendium i etatu. */
function ProgramCard({ stage, eyebrow, title, meta, side, children }: {
  stage: Stage4; eyebrow: string; title: string; meta: Meta[]; side?: React.ReactNode; children: React.ReactNode;
}) {
  const Icon = STAGE_ICON[stage];
  return (
    <article className="card pc" style={{ ["--tone" as string]: TONE(stage) }}>
      <header className="pc-h">
        <span className="pc-ic"><Icon /></span>
        <div className="pc-t">
          <span className="eyebrow">{eyebrow}</span>
          <h3 className="h2">{title}</h3>
        </div>
        {side}
      </header>
      <ul className="pc-meta">
        {meta.map(([I, k, v]) => <li key={k}><I /><span><small>{k}</small>{v}</span></li>)}
      </ul>
      <div className="pc-b">{children}</div>
    </article>
  );
}

/** Kolumna w karcie: lista uczestników (siatka) albo kolejka decyzji. */
function Col({ label, n, tone, children }: { label: string; n: number; tone?: "dec" | "empty"; children: React.ReactNode }) {
  return (
    <section className={`pc-col${tone ? ` ${tone}` : ""}`}>
      <div className="pc-col-h"><span className="eyebrow">{label}</span><span className="pc-n">{n}</span></div>
      {children}
    </section>
  );
}

/** Mały kafelek uczestnika: klik otwiera profil. */
function Mini({ p, sub, tag, tone }: { p: Person; sub: string; tag?: string; tone?: "ok" | "new" }) {
  const { openProfile } = useStore();
  return (
    <button className={`mini${tone ? ` ${tone}` : ""}`} onClick={() => openProfile(p.id)}>
      <Avatar p={p} />
      <span className="mini-t"><b>{p.name}</b><span>{sub}</span>{tag && <em>{tag}</em>}</span>
    </button>
  );
}

/** Kafelek „+ Dodaj”: rozwija listę osób, które spełniają warunki etapu. */
function AddTile({ label, hint, options, meta, onAdd }: { label: string; hint: string; options: Person[]; meta: (p: Person) => string; onAdd: (p: Person) => void }) {
  const [open, setOpen] = useState(false);
  return (
    <>
      <button className={`mini add${open ? " on" : ""}`} onClick={() => setOpen((o) => !o)} aria-expanded={open}>
        <span className="add-ic">{open ? <IcX /> : <IcPlus />}</span>
        <span className="mini-t"><b>{label}</b><span>{options.length ? `${options.length} spełnia warunki` : "nikt nie spełnia warunków"}</span></span>
      </button>
      {open && (
        <div className="picker">
          <span className="xs muted">{hint}</span>
          {options.map((p) => (
            <div key={p.id} className="pick">
              <Avatar p={p} />
              <span className="mini-t"><b>{p.name}</b><span>{meta(p)}</span></span>
              <button className="btn small soft" onClick={() => { onAdd(p); if (options.length === 1) setOpen(false); }}><IcPlus /> Dodaj</button>
            </div>
          ))}
          {!options.length && <span className="sm muted">Nikogo więcej na tej liście.</span>}
        </div>
      )}
    </>
  );
}

/** Wiersz w kolejce decyzji: osoba i dwa przyciski. */
function Decision({ p, meta, yes, onYes, onNo, disabled }: { p: Person; meta: string; yes: string; onYes: () => void; onNo?: () => void; disabled?: boolean }) {
  const { openProfile } = useStore();
  return (
    <div className="drow">
      <button className="plain" onClick={() => openProfile(p.id)} aria-label={`Profil: ${p.name}`}><Avatar p={p} /></button>
      <span className="mini-t"><b>{p.name}</b><span>{meta}</span></span>
      <span className="drow-a">
        <button className="btn small" onClick={onYes} disabled={disabled}><IcCheck /> {yes}</button>
        {onNo && <button className="ibtn" onClick={onNo} aria-label="Odrzuć" title="Odrzuć"><IcX /></button>}
      </span>
    </div>
  );
}

/** Pasek warunków etapu: co student spełnia, co Warta daje. */
function StageRules({ n, onAll }: { n: number; onAll: () => void }) {
  const r = RULES.find((x) => x.n === n)!;
  const Icon = STAGE_ICON[r.key];
  return (
    <section className="cond" style={{ ["--tone" as string]: TONE(r.key) }}>
      <div className="cond-h">
        <span className="pc-ic"><Icon /></span>
        <span className="stack" style={{ gap: 2 }}><span className="eyebrow">Warunki etapu {r.n}</span><b>{r.name} · {r.when}</b><span className="xs muted">Wejście: {r.entry}</span><button className="link cond-all" onClick={onAll}>Wszystkie zasady →</button></span>
      </div>
      <div className="cond-c"><span className="cond-l"><IcCheck /> Student spełnia</span><ul>{r.student.map((x) => <li key={x}>{x}</li>)}</ul></div>
      <div className="cond-c give"><span className="cond-l"><IcGift /> Warta daje</span><ul>{r.warta.map((x) => <li key={x}>{x}</li>)}</ul></div>
    </section>
  );
}

/**
 * Program: zarządzanie ścieżką. Kafelki uczelni filtrują, schodki etapów pokazują karty programu
 * (konkursy, praktyki, stypendium, etaty) z uczestnikami i decyzjami.
 */
export default function Flow() {
  const { people, practices, propose, decide, updatePerson, say, priority } = useStore();
  const [uni, setUni] = useState("");
  const [stage, setStage] = useState<string | null>("2");
  const [page, setPage] = useState<"sciezka" | "zasady" | "koszty">("sciezka");
  const inUni = (p: Person) => !uni || p.school === uni;
  const at = (n: number) => people.filter((p) => LEVEL[p.step] === n && inUni(p));
  const confirmedN = practices.reduce((a, pr) => a + pr.proposals.filter((q) => q.status === "confirmed" && (!uni || q.uni === uni)).length, 0);
  const waiting = practices.reduce((a, pr) => a + pr.proposals.filter((q) => q.status === "proposed" && (!uni || q.uni === uni)).length, 0);
  const canScholar = at(2).filter((p) => (p.score ?? 0) >= 4 || p.hire);
  const canHire = at(3).filter((p) => p.grad <= 2027);
  const inPractice = new Set(practices.flatMap((pr) => pr.proposals.filter((q) => q.status !== "rejected").map((q) => q.person)));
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
  const fitName = (p: Person) => POSITIONS.filter((x) => fits(p, x)).map((x) => POS_SHORT[x.id])[0];

  return (
    <>
      <div className="head">
        <div>
          <span className="eyebrow">Program · od konkursu do etatu</span>
          <h1 className="title">Kto jest na którym etapie i co dalej</h1>
          <p className="lead">Kliknij uczelnię, żeby zawęzić. Każdy etap to karty programu: kto bierze udział, kogo dodać i komu dać kolejny krok.</p>
        </div>
        <div className="seg" role="group" aria-label="Widok">
          <button className={page === "sciezka" ? "on" : undefined} onClick={() => setPage("sciezka")}>Ścieżka</button>
          <button className={page === "zasady" ? "on" : undefined} onClick={() => setPage("zasady")}>Zasady i warunki</button>
          <button className={page === "koszty" ? "on" : undefined} onClick={() => setPage("koszty")}>Koszty i KPI</button>
        </div>
      </div>

      {page === "koszty" ? <Costs /> : page === "zasady" ? <Rules /> : (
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
                  <span className="xs muted">Koordynator: {u.lead}</span>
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

          {stage !== null && <StageRules n={Number(stage)} onAll={() => setPage("zasady")} />}

          {show("1") && (
            <div className="stack" style={{ gap: 14 }}>
              {stage === null && <span className="eyebrow stage-title">1 · Projekt</span>}
              <div className="pcgrid">
              {Object.entries(UNIS).filter(([k]) => k !== "Liceum" && (!uni || uni === k)).map(([k, u]) => {
                const ps = people.filter((p) => p.school === k && p.step === "projekt");
                const pool = people.filter((p) => p.school === k && p.step === "pula");
                return (
                  <ProgramCard key={k} stage="projekt" eyebrow={`Konkurs projektowy · ${k}`} title={u.contest}
                    meta={[[IcUni, "Uczelnia", u.name], [IcUser, "Koordynator", u.lead], [IcCal, "Termin", u.when], [IcGift, "Nagrody", "5 000 zł"]]}
                    side={<div className="pc-big"><b>{ps.length}</b><span className="xs">w konkursie</span></div>}>
                    <Col label="Uczestnicy" n={ps.length}>
                      <div className="mgrid">
                        {ps.map((p) => <Mini key={p.id} p={p} sub={`${p.field} · ${p.year}`} tag={fitName(p) ? `pasuje: ${fitName(p)}` : undefined} />)}
                        <AddTile label="Dodaj uczestnika" hint={`Osoby z bazy z ${k}, jeszcze bez konkursu:`} options={pool}
                          meta={(p) => `${p.field} · ${p.year} · ${p.home}, ${p.km} km`} onAdd={(p) => move(p, "projekt", `Zapisany do konkursu ${k}`)} />
                      </div>
                    </Col>
                  </ProgramCard>
                );
              })}
              </div>
            </div>
          )}

          {show("2") && (
            <div className="stack" style={{ gap: 14 }}>
              {stage === null && <span className="eyebrow stage-title">2 · Praktyka</span>}
              <div className="pcgrid">
              {practices.map((pr) => {
                const pos = POSITIONS.find((x) => x.id === pr.pos)!;
                const confirmed = pr.proposals.filter((q) => q.status === "confirmed").map((q) => people.find((x) => x.id === q.person)!).filter((p) => p && inUni(p));
                const done2026 = people.filter((p) => p.step === "praktyka" && inUni(p) && (p.slot ? p.slot.startsWith(pr.pos + "-") : fits(p, pos)) && !confirmed.includes(p));
                const props = pr.proposals.filter((q) => q.status === "proposed" && (!uni || q.uni === uni));
                const used = pr.proposals.filter((q) => q.status === "confirmed").length;
                const full = used >= pr.places;
                const options = people.filter((p) => LEVEL[p.step] <= 1 && inUni(p) && fits(p, pos) && !inPractice.has(p.id) && p.school !== "Liceum")
                  .sort((a, b) => LEVEL[b.step] - LEVEL[a.step] || a.km - b.km);
                if (uni && !confirmed.length && !done2026.length && !props.length) return null;
                return (
                  <ProgramCard key={pr.id} stage="praktyka" eyebrow={`Płatna praktyka · ${pos.dept}`} title={pr.title}
                    meta={[[IcUser, "Mistrz", pr.mentor], [IcCal, "Termin", pr.when], [IcCoin, "Stawka", `${String(pr.pay).replace(/\B(?=(\d{3})+$)/g, " ")} zł/mies.`], [IcBed, "Nocleg", pr.lodging ? "zapewniony" : "nie"]]}
                    side={<Seats used={used} total={pr.places} pending={props.length} label="miejsc 2027" />}>
                    <div className="pc-cols two">
                      <Col label="Uczestnicy" n={confirmed.length + done2026.length}>
                        <div className="mgrid">
                          {confirmed.map((p) => <Mini key={p.id} p={p} tone="ok" sub={`${p.school} · ${p.field}`} tag="przyjęty · lato 2027" />)}
                          {done2026.map((p) => <Mini key={p.id} p={p} sub={`${p.school} · ${p.field}`} tag={`ukończona 2026 · ocena ${p.score ?? "–"}/5${p.hire ? " · „zatrudniłbym”" : ""}`} />)}
                          {!full && (
                            <AddTile label="Dodaj praktykanta" hint={`Pasujący do stanowiska, bez praktyki. Kadry mogą dodać osobę z bazy, np. zapisaną kodem QR:`} options={options}
                              meta={(p) => `${p.school} · ${p.field} · ${p.home}, ${p.km} km`}
                              onAdd={(p) => { propose(pr.id, { person: p.id, uni: p.school, by: "kadry Warty" }); decide(pr.id, p.id, "confirmed"); say(`${p.name}: przyjęty na praktykę`); }} />
                          )}
                        </div>
                      </Col>
                      {(
                        <Col label="Propozycje uczelni" n={props.length} tone={props.length ? "dec" : "empty"}>
                          {props.map((q) => {
                            const p = people.find((x) => x.id === q.person);
                            if (!p) return null;
                            return <Decision key={q.person} p={p} meta={`${q.uni} · poleca ${q.by}${q.note ? ` · ${q.note}` : ""}`} yes="Przyjmij" disabled={full}
                              onYes={() => { decide(pr.id, p.id, "confirmed"); say(`${p.name}: przyjęty na praktykę`); }}
                              onNo={() => { decide(pr.id, p.id, "rejected"); say(`${p.name}: uczelnia dostanie informację`); }} />;
                          })}
                          {full && props.length > 0 && <span className="xs muted">Wszystkie miejsca zajęte. Odrzuć albo przenieś na inną praktykę.</span>}
                          {!props.length && <span className="xs muted">{full ? "Wszystkie miejsca zajęte." : "Uczelnie jeszcze nikogo nie zaproponowały. Opiekun na uczelni widzi wolne miejsca w swojej aplikacji."}</span>}
                        </Col>
                      )}
                    </div>
                  </ProgramCard>
                );
              })}
              </div>
            </div>
          )}

          {show("3") && (
            <div className="stack" style={{ gap: 14 }}>
              {stage === null && <span className="eyebrow stage-title">3 · Stypendium</span>}
              <ProgramCard stage="stypendium" eyebrow="Stypendium z umową · rok akademicki 2027/28" title="Stypendium Warty dla najlepszych praktykantów"
                meta={[[IcCoin, "Kwota", "1 500 zł/mies. · 2 000 zł priorytet"], [IcDoc, "Umowa", "2 lata pracy po obronie"], [IcFlag, "Zwrot", "proporcjonalny, bez odsetek"], [IcUser, "Decyzja", "dyrektor techniczny"]]}
                side={<Seats used={at(3).length} total={4} pending={canScholar.length} label="stypendiów na rok" />}>
                <div className="pc-cols two">
                  <Col label="Stypendyści" n={at(3).length}>
                    <div className="mgrid">
                      {at(3).map((p) => {
                        const pos = p.slot ? POSITIONS.find((x) => p.slot!.startsWith(x.id + "-")) : undefined;
                        return <Mini key={p.id} p={p} tone="ok" sub={`${p.school} · dyplom ${p.grad}`} tag={`${pos && priority.has(pos.id) ? "2 000" : "1 500"} zł · ${slotLabel(p.slot) ?? "bez miejsca"}`} />;
                      })}
                      {!at(3).length && <span className="sm muted">Nikt nie ma jeszcze stypendium.</span>}
                    </div>
                  </Col>
                  <Col label="Po praktyce, spełniają warunki" n={canScholar.length} tone="dec">
                    {canScholar.map((p) => <Decision key={p.id} p={p} meta={`${p.school} · ocena ${p.score}/5${p.hire ? " · „zatrudniłbym”" : ""}${p.km > 50 ? ` · ${p.km} km: deklaracja przeprowadzki` : ""}`}
                      yes="Przyznaj" onYes={() => move(p, "stypendium", "Przyznano stypendium")} />)}
                    {!canScholar.length && <span className="sm muted">Nikt nie spełnia teraz warunków (praktyka i ocena co najmniej 4/5).</span>}
                  </Col>
                </div>
              </ProgramCard>
            </div>
          )}

          {show("4") && (
            <div className="stack" style={{ gap: 14 }}>
              {stage === null && <span className="eyebrow stage-title">4 · Etat</span>}
              <ProgramCard stage="etat" eyebrow="Etat i wdrożenie · 2027" title="Etaty po obronie dla stypendystów"
                meta={[[IcCal, "Wdrożenie", "12 mies. (9 po praktyce)"], [IcDoc, "Egzamin", "wewnętrzny, po roku"], [IcUser, "Opiekun", "mistrz ze stanowiska"], [IcCoin, "Pensja", "według siatki płac"]]}
                side={<div className="pc-big"><b>{at(4).length + canHire.length}</b><span className="xs">etatów w 2027</span></div>}>
                <div className="pc-cols two">
                  <Col label="Na etacie" n={at(4).length}>
                    <div className="mgrid">
                      {at(4).map((p) => <Mini key={p.id} p={p} tone="ok" sub={`${p.school} · ${slotLabel(p.slot) ?? "–"}`} tag="wdrożenie z mistrzem" />)}
                      {!at(4).length && <span className="sm muted">Pierwsze etaty z programu: po obronach w 2027.</span>}
                    </div>
                  </Col>
                  <Col label="Gotowi do etatu" n={canHire.length} tone="dec">
                    {canHire.map((p) => <Decision key={p.id} p={p} meta={`dyplom ${p.grad} · następca: ${slotLabel(p.slot) ?? "–"}`} yes="Zatrudnij" onYes={() => move(p, "etat", "Zatrudniony, start wdrożenia")} />)}
                    {!canHire.length && <span className="sm muted">Nikt nie jest jeszcze gotowy do etatu.</span>}
                  </Col>
                </div>
              </ProgramCard>
            </div>
          )}
        </>
      )}
    </>
  );
}
