"use client";

/**
 * Etapy jako „schodki”: kolejne kroki od lewej do prawej, kolor od jasnego do ciemnego, połączone strzałką.
 * Ten sam komponent w Planie (widok roku), Kandydatach i Programie.
 */
export type StepItem = { key: string; n: number; label: string; count: number; sub?: string };

const TONES = ["#9dbbe6", "#5b8fd4", "#3a6fb8", "#1d4f8f", "#3f7a12"];

export default function StepTabs({ items, value, onChange, all }: {
  items: StepItem[]; value: string | null; onChange: (k: string | null) => void; all?: { label: string; count: number };
}) {
  return (
    <div className="steps-wrap">
      {all && (
        <button className={`steps-all${value === null ? " on" : ""}`} onClick={() => onChange(null)} aria-pressed={value === null}>
          <span className="steps-all-c">{all.count}</span>
          <span className="xs">{all.label}</span>
        </button>
      )}
      <div className="steps" role="tablist">
        {items.map((it, i) => (
          <button key={it.key} role="tab" aria-selected={value === it.key} className={`step${value === it.key ? " on" : ""}${i === items.length - 1 ? " last" : ""}`}
            style={{ ["--tone" as string]: TONES[Math.min(it.n, TONES.length - 1)] }} onClick={() => onChange(value === it.key ? (all ? null : it.key) : it.key)}>
            <span className="step-top"><span className="step-n">{it.n === 0 ? "·" : it.n}</span><span className="step-l">{it.label}</span></span>
            <span className="step-c">{it.count}</span>
            {it.sub && <span className="step-s">{it.sub}</span>}
          </button>
        ))}
      </div>
    </div>
  );
}
