"use client";

import { memo, useEffect, useRef, useState } from "react";
import Markdown from "react-markdown";
import remend from "remend";
import { z } from "zod";
import { applyCommand, chatData, command, type Command } from "@/lib/chat";
import { useStore } from "@/lib/store";
import { IcCal, IcCheck, IcDoc, IcFlag, IcX } from "./icons";

type Message = { role: "user" | "assistant"; text: string; receipt?: string };
const suggestions = [
  { Icon: IcFlag, text: "Które stanowiska nie mają następców?" },
  { Icon: IcDoc, text: "Jakie sprawy czekają na wysłanie?" },
  { Icon: IcCal, text: "Co mamy w kalendarzu wydarzeń?" },
];
const labels: Record<string, string> = {
  person: "Kandydat", pos: "Stanowisko", slot: "Miejsce", text: "Treść", by: "Zgłaszający", uni: "Uczelnia",
  priority: "Priorytet", id: "Rekord", title: "Nazwa", year: "Rok", note: "Notatka", present: "Obecność",
  fit: "Próg dopasowania", maybe: "Próg do rozważenia", name: "Nazwa", school: "Uczelnia", field: "Kierunek",
  step: "Etap", grad: "Rok dyplomu", home: "Miejscowość", action: "Działanie", due: "Termin", message: "Wiadomość",
  why: "Powód", kind: "Rodzaj", channel: "Kanał", date: "Data", city: "Miasto", gains: "Korzyści", capacity: "Liczba miejsc",
  type: "Typ", w: "Wagi", levels: "Poziomy", pts: "Punkty", what: "Opis", source: "Źródło", score: "Ocena",
  club: "Koło naukowe", certs: "Uprawnienia", relocate: "Przeprowadzka", hire: "Rekomendacja zatrudnienia",
};
const titleOf = (key: string) => key.replaceAll("_", " ").replace(/^./, c => c.toLocaleUpperCase("pl"));
const actionTitle: Record<Command["op"], string> = {
  dodaj_kandydata: "Dodanie kandydata", zmien_kandydata: "Zmiana profilu kandydata", przypisz_miejsce: "Przypisanie miejsca",
  dodaj_notatke: "Dodanie notatki", wyslij_wiadomosc: "Wysłanie wiadomości", ustaw_priorytet: "Zmiana priorytetu",
  dodaj_sprawe: "Dodanie sprawy", zmien_sprawe: "Zmiana sprawy", zamknij_sprawe: "Zamknięcie sprawy",
  dodaj_wydarzenie: "Dodanie wydarzenia", ustaw_udzial: "Zmiana udziału", ustaw_obecnosc: "Zmiana obecności",
  zglos_na_praktyke: "Zgłoszenie na praktykę", rozpatrz_praktyke: "Decyzja o praktyce", korekta_odejscia: "Korekta roku odejścia",
  mapuj_stanowisko: "Powiązanie stanowiska", zmien_kryterium: "Zmiana kryterium", ustaw_progi: "Zmiana progów oceny",
  szukaj_sygnalow: "Wyszukiwanie sygnałów", status_sygnalu: "Zmiana statusu sygnału",
};

function formatValue(value: unknown): string {
  if (value == null || value === "") return "Brak";
  if (typeof value === "boolean") return value ? "Tak" : "Nie";
  if (Array.isArray(value)) return value.map(formatValue).join("\n") || "Brak";
  if (typeof value === "object") return Object.entries(value).map(([k, v]) => `${labels[k] ?? titleOf(k)}: ${formatValue(v)}`).join("\n");
  return String(value);
}

function ChatIcon() {
  return <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M20 12a7 7 0 0 1-7 7H8l-5 3V9a6 6 0 0 1 6-6h5a6 6 0 0 1 6 6Z" /><path d="M7.5 9h8M7.5 13h5" /></svg>;
}
const reply = z.object({ text: z.string().trim().min(1), action: command.nullish() });
const commands = z.toJSONSchema(command);

const Answer = memo(function Answer({ text }: { text: string }) {
  return <Markdown skipHtml components={{ img: ({ alt }) => alt ?? null }}>{text}</Markdown>;
});

export default function Chat() {
  const store = useStore();
  const dialog = useRef<HTMLDialogElement>(null);
  const log = useRef<HTMLDivElement>(null);
  const input = useRef<HTMLTextAreaElement>(null);
  const lock = useRef(false);
  const follow = useRef(true);
  const [history, setHistory] = useState<Message[]>([]);
  const [question, setQuestion] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [proposal, setProposal] = useState<Command | null>(null);
  const [writing, setWriting] = useState("");
  const [visibleEnd, setVisibleEnd] = useState(0);

  useEffect(() => {
    if (follow.current) log.current?.scrollTo(0, log.current.scrollHeight);
  }, [history, busy, proposal, error, visibleEnd, writing]);

  useEffect(() => {
    if (!writing) return;
    const motion = window.matchMedia("(prefers-reduced-motion: reduce)");
    const finish = () => setWriting("");
    if (motion.matches) { finish(); return; }
    const ends = Array.from(writing.matchAll(/\S+\s*/gu), word => word.index + word[0].length);
    const start = performance.now();
    const pace = Math.min(48, 4500 / ends.length);
    let frame = 0;
    function advance(now: number) {
      const index = Math.floor((now - start) / pace);
      if (index >= ends.length - 1) { finish(); return; }
      setVisibleEnd(ends[Math.max(0, index)]);
      frame = requestAnimationFrame(advance);
    }
    frame = requestAnimationFrame(advance);
    motion.addEventListener("change", finish);
    return () => { cancelAnimationFrame(frame); motion.removeEventListener("change", finish); };
  }, [writing]);

  async function send() {
    const text = question.trim();
    if (!text || lock.current || proposal || writing) return;
    follow.current = true;
    lock.current = true;
    setBusy(true);
    setError("");
    const messages: Message[] = [...history, { role: "user", text }];
    setHistory(messages);
    setQuestion("");
    try {
      const scout = await fetch("/api/signals", { cache: "no-store" }).then(r => r.ok ? r.json() : null).catch(() => null);
      const response = await fetch("/api/ai/chat", {
        method: "POST", headers: { "content-type": "application/json" },
        body: JSON.stringify({ history: messages.slice(-24).map(({ role, text }) => ({ role, text })), data: chatData(store, scout), commands }),
      });
      const body = await response.json().catch(() => null);
      if (!response.ok || !body) throw new Error(typeof body?.detail === "string" ? body.detail : `Trasa /api/ai/chat nie zwróciła odpowiedzi JSON (HTTP ${response.status}). Sprawdź wdrożenie serwera Next.js.`);
      const result = reply.safeParse(body);
      if (!result.success) throw new Error("Niepoprawna odpowiedź AI. Spróbuj ponownie.");
      setHistory([...messages, { role: "assistant", text: result.data.text }]);
      if (dialog.current?.open && !window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
        setVisibleEnd(0);
        setWriting(result.data.text);
      }
      setProposal(result.data.action ?? null);
    } catch (e) {
      setHistory(history);
      setQuestion(text);
      setError(e instanceof Error ? e.message : "Nie udało się połączyć z AI.");
    } finally { setBusy(false); lock.current = false; }
  }

  async function decide(accept: boolean) {
    if (!proposal || lock.current) return;
    lock.current = true;
    setBusy(true);
    setError("");
    try {
      if (accept) await applyCommand(store, proposal);
      const status = accept ? "Wykonano" : "Anulowano";
      setHistory(prev => [...prev, { role: "assistant", text: `${status}: ${JSON.stringify(proposal)}`, receipt: `${actionTitle[proposal.op]} — ${status.toLocaleLowerCase("pl")}.` }]);
      setProposal(null);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Nie udało się zapisać zmiany.");
    } finally { setBusy(false); lock.current = false; }
  }

  return <>
    <button className="btn chat-launch" onClick={() => dialog.current?.showModal()} aria-haspopup="dialog"><ChatIcon />Czat AI</button>
    <dialog ref={dialog} className="chat-drawer" aria-labelledby="chat-title" onClose={() => setWriting("")}>
      <header><span className="chat-mark"><ChatIcon /></span><div><h2 id="chat-title">Asystent kadr</h2><small>Zmiana Warty</small></div><button className="btn ghost small" aria-label="Zamknij czat" onClick={() => dialog.current?.close()}><IcX /></button></header>
      <div className="chat-log" role="log" aria-label="Rozmowa" ref={log} onScroll={e => {
        const box = e.currentTarget;
        follow.current = box.scrollHeight - box.scrollTop - box.clientHeight < 40;
      }}>
        {!history.length && <div className="chat-welcome"><h3>Co chcesz sprawdzić?</h3><p>Zapytaj o dane programu lub zleć zmianę. Zatwierdzisz ją przed zapisem.</p>
          <div className="chat-suggestions">{suggestions.map(({ Icon, text }) => <button key={text} onClick={() => { setQuestion(text); input.current?.focus(); }}><Icon />{text}</button>)}</div>
        </div>}
        {history.map((m, i) => m.receipt ? <p key={i} className="chat-receipt">{m.receipt}</p> : <section key={i} className={`chat-message ${m.role}`}>
          <strong>{m.role === "user" ? "Ty" : "Asystent kadr"}</strong>
          {writing && i === history.length - 1 ? <>
            <p className="chat-sr">{m.text}</p>
            <div className="chat-markdown chat-writing" aria-hidden="true" inert><Answer text={remend(writing.slice(0, visibleEnd).trimEnd())} /></div>
          </> : m.role === "assistant" ? <div className="chat-markdown"><Answer text={m.text} /></div> : <p>{m.text}</p>}
        </section>)}
        {busy && <p role="status" className="chat-thinking">
          <span className="chat-pulse" aria-hidden="true"><i /><i /><i /></span>
          {proposal ? "Zapisywanie…" : "Asystent myśli…"}
        </p>}
        {proposal && !writing && <section className="chat-proposal"><h3>{actionTitle[proposal.op]}</h3><small>Zmiana do zatwierdzenia</small>
          <dl>{Object.entries(proposal).filter(([k]) => k !== "op").flatMap(([k, v]) => k === "dane" ? Object.entries(v) : [[k, v]]).map(([k, v]) =>
            <div key={k}><dt>{labels[k] ?? titleOf(k)}</dt><dd>{k === "person" ? store.people.find(p => p.id === v)?.name ?? v : k === "pos" ? store.positions.find(p => p.id === v)?.name ?? formatValue(v) : formatValue(v)}</dd></div>)}</dl>
          <button disabled={busy} className="btn small" onClick={() => decide(true)}><IcCheck />Zatwierdź</button>{" "}
          <button disabled={busy} className="btn small ghost" onClick={() => decide(false)}>Anuluj</button>
        </section>}
        {error && <p className="chat-error" role="alert">{error}</p>}
      </div>
      <form onSubmit={e => { e.preventDefault(); void send(); }}>
        <div className="chat-compose"><textarea id="chat-input" ref={input} aria-label="Wiadomość" maxLength={4000} disabled={busy || !!proposal} value={question} onChange={e => setQuestion(e.target.value)} onKeyDown={e => { if (e.key === "Enter" && !e.shiftKey && !e.nativeEvent.isComposing) { e.preventDefault(); void send(); } }} placeholder="Napisz do asystenta…" />
          {writing ? <button type="button" className="btn small ghost" onClick={() => setWriting("")}>Pokaż całość</button>
            : <button className="btn small" disabled={busy || !!proposal || !question.trim()}>Wyślij</button>}
        </div>
        <small>OpenRouter otrzymuje rozmowę i dane potrzebne do odpowiedzi, także imienne.</small>
      </form>
    </dialog>
  </>;
}
