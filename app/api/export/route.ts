import { stageName } from "@/lib/constants";
import { getStudents } from "@/lib/data";

export const dynamic = "force-dynamic";

const esc = (v: unknown) => {
  let s = v == null ? "" : String(v);
  if (/^[=+\-@]/.test(s)) s = `'${s}`;
  return /[";\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
};

export function GET() {
  const head = ["Imię i nazwisko", "Uczelnia", "Kierunek", "Rok", "Dyplom", "Miejscowość", "km", "Etap", "Szansa na etat", "Status", "Ostatni sygnał", "Data", "E-mail", "Telefon"];
  const rows = getStudents().map((s) => [
    s.name, s.uni_name, s.field, s.year_label, s.grad_year, s.home, s.km, `${s.level} ${stageName(s.level)}`, `${Math.round(s.potential * 100)}%`, s.status, s.last_title, s.last_date, s.email, s.phone,
  ]);
  const csv = "﻿" + [head, ...rows].map((r) => r.map(esc).join(";")).join("\r\n");
  return new Response(csv, {
    headers: { "Content-Type": "text/csv; charset=utf-8", "Content-Disposition": 'attachment; filename="powrot-do-warty.csv"' },
  });
}
