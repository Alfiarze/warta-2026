import { MONTHS_GEN, MONTHS_NOM, MONTHS_SHORT } from "./constants";

export function today(): string {
  return isoDate(new Date());
}

export function isoDate(d: Date): string {
  const p = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`;
}

export function addDays(iso: string, days: number): string {
  const d = new Date(iso + "T12:00:00");
  d.setDate(d.getDate() + days);
  return isoDate(d);
}

export function daysSince(iso: string | null | undefined): number {
  if (!iso) return Infinity;
  const a = new Date(iso + "T12:00:00").getTime();
  const b = new Date(today() + "T12:00:00").getTime();
  return Math.round((b - a) / 86400000);
}

/** „dziś”, „3 dni temu”, „2 tyg. temu”, „miesiąc temu”, a starsze jako „marzec 2025”. */
export function ago(iso: string | null | undefined): string {
  if (!iso) return "–";
  const d = daysSince(iso);
  if (d < 0) return longDate(iso);
  if (d === 0) return "dziś";
  if (d === 1) return "wczoraj";
  if (d < 14) return `${d} dni temu`;
  if (d < 30) return `${Math.round(d / 7)} tyg. temu`;
  if (d < 45) return "miesiąc temu";
  if (d < 75) return "2 miesiące temu";
  const dt = new Date(iso + "T12:00:00");
  return `${MONTHS_NOM[dt.getMonth()]} ${dt.getFullYear()}`;
}

export function longDate(iso: string | null | undefined): string {
  if (!iso) return "–";
  const d = new Date(iso + "T12:00:00");
  return `${d.getDate()} ${MONTHS_GEN[d.getMonth()]} ${d.getFullYear()}`;
}

export function shortDue(iso: string | null | undefined): string {
  if (!iso) return "";
  const d = daysSince(iso);
  if (d === 0) return "dziś";
  if (d > 0) return "zaległe";
  const dt = new Date(iso + "T12:00:00");
  return `do ${dt.getDate()} ${MONTHS_SHORT[dt.getMonth()].toLowerCase()}`;
}

export function dayMonth(iso: string): { day: string; month: string } {
  const d = new Date(iso + "T12:00:00");
  return { day: String(d.getDate()).padStart(2, "0"), month: MONTHS_SHORT[d.getMonth()] };
}

export function initials(name: string): string {
  return name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((w) => w[0]!.toUpperCase())
    .join("");
}

export function longToday(): string {
  const d = new Date();
  const days = ["Niedziela", "Poniedziałek", "Wtorek", "Środa", "Czwartek", "Piątek", "Sobota"];
  return `${days[d.getDay()]}, ${d.getDate()} ${MONTHS_GEN[d.getMonth()]} ${d.getFullYear()}`;
}

/** Rok rozpoczęcia bieżącego roku akademickiego (od września). */
export function academicYear(d = new Date()): number {
  return d.getMonth() >= 8 ? d.getFullYear() : d.getFullYear() - 1;
}

/** Polska odmiana: 1 osoba, 2 osoby, 5 osób. */
export function plural(n: number, one: string, few: string, many: string): string {
  const a = Math.abs(n) % 100;
  const b = a % 10;
  if (n === 1) return one;
  if (b >= 2 && b <= 4 && (a < 12 || a > 14)) return few;
  return many;
}

export function fmt1(n: number): string {
  return (Math.round(n * 10) / 10).toLocaleString("pl-PL", { maximumFractionDigits: 1 });
}
