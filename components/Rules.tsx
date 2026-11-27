"use client";

import { STEPS } from "@/lib/mock";
import { PRACTICE_RULES, RELOCATION, RULES, SCHOLAR_RULES, UNI_DOES, UNI_GETS } from "@/lib/rules";
import { IcCheck, IcGift, IcMove, IcPractice, IcScholar, IcSwap, IcUni, STAGE_ICON } from "./icons";

const tone = (k: string) => STEPS.find((s) => s.id === k)!.color;

/** Zasady i warunki programu: karta warunków etapów, praktyka, stypendium, uczelnia, relokacja. */
export default function Rules() {
  return (
    <>
      <section className="card rpath">
        <div className="card-h">
          <div className="stack" style={{ gap: 2 }}>
            <h2 className="h2">Cztery kroki: co spełnia student, co daje Warta</h2>
            <span className="sm muted">Każdy krok ma jasne wejście, obowiązki po obu stronach i warunek przejścia dalej.</span>
          </div>
        </div>
        <div className="rgrid">
          {RULES.map((r, i) => {
            const Icon = STAGE_ICON[r.key];
            return (
              <article key={r.key} className="rcol" style={{ ["--tone" as string]: tone(r.key) }}>
                <header>
                  <span className="pc-ic"><Icon /></span>
                  <span className="stack" style={{ gap: 0 }}><span className="rnum">Krok {r.n} · {r.when}</span><b>{r.name}</b></span>
                </header>
                <p className="rentry"><span>Wejście</span>{r.entry}</p>
                <div className="rlist"><span className="cond-l"><IcCheck /> Student spełnia</span><ul>{r.student.map((x) => <li key={x}>{x}</li>)}</ul></div>
                <div className="rlist give"><span className="cond-l"><IcGift /> Warta daje</span><ul>{r.warta.map((x) => <li key={x}>{x}</li>)}</ul></div>
                <p className="rnext"><span>{i < RULES.length - 1 ? "Dalej, gdy" : "Cel"}</span>{r.next}</p>
              </article>
            );
          })}
        </div>
      </section>

      <div className="rtwo">
        <section className="card rbox" style={{ ["--tone" as string]: tone("praktyka") }}>
          <header><span className="pc-ic"><IcPractice /></span><span className="stack" style={{ gap: 0 }}><span className="eyebrow">Zasady praktyki</span><b className="rbig">5 200 zł <small>brutto / mies.</small></b></span></header>
          <dl className="rdl">{PRACTICE_RULES.map(([k, v]) => <div key={k}><dt>{k}</dt><dd>{v}</dd></div>)}</dl>
        </section>
        <section className="card rbox" style={{ ["--tone" as string]: tone("stypendium") }}>
          <header><span className="pc-ic"><IcScholar /></span><span className="stack" style={{ gap: 0 }}><span className="eyebrow">Zasady stypendium</span><b className="rbig">1 500 zł <small>/ mies. · 10 miesięcy</small></b></span></header>
          <dl className="rdl">{SCHOLAR_RULES.map(([k, v]) => <div key={k}><dt>{k}</dt><dd>{v}</dd></div>)}</dl>
        </section>
      </div>

      <div className="rtwo">
        <section className="card rbox" style={{ ["--tone" as string]: "var(--navy)" }}>
          <header><span className="pc-ic"><IcUni /></span><span className="stack" style={{ gap: 0 }}><span className="eyebrow">Współpraca z uczelnią</span><b className="rbig">8 000 zł <small>na uczelnię rocznie</small></b></span></header>
          <div className="runi">
            <div>
              <span className="cond-l">Koordynator robi</span>
              <ol>{UNI_DOES.map((x) => <li key={x}>{x}</li>)}</ol>
            </div>
            <div>
              <span className="cond-l"><IcGift /> Co dostaje</span>
              <dl className="rdl tight">{UNI_GETS.map(([k, v]) => <div key={k}><dt>{k}</dt><dd>{v}</dd></div>)}</dl>
            </div>
          </div>
          <span className="xs muted">Koordynator ma płatne zlecenie, bo bez niego konkurs i wskazywanie najlepszych się nie utrzyma. Koszt jest w kosztorysie programu.</span>
        </section>

        <section className="card rbox" style={{ ["--tone" as string]: "#3f7a12" }}>
          <header><span className="pc-ic"><IcMove /></span><span className="stack" style={{ gap: 0 }}><span className="eyebrow">Relokacja spoza regionu</span><b className="rbig">Deklaracja <small>wzajemna, przy stypendium</small></b></span></header>
          <div className="rswap">
            <div><span className="cond-l">Warta</span><ul>{RELOCATION.warta.map((x) => <li key={x}>{x}</li>)}</ul></div>
            <span className="rswap-ic" aria-hidden="true"><IcSwap /></span>
            <div><span className="cond-l">Student</span><ul>{RELOCATION.student.map((x) => <li key={x}>{x}</li>)}</ul></div>
          </div>
          <span className="xs muted">{RELOCATION.note}</span>
        </section>
      </div>
    </>
  );
}
