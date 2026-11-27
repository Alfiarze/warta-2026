import { levelName } from "@/lib/constants";
import { getStudents } from "@/lib/data";

export const dynamic = "force-dynamic";

const esc = (v: unknown) => {
  const s = v == null ? "" : String(v);
  return /[";\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
};

export function GET() {
  const head = ["Imię i nazwisko", "Uczelnia", "Kierunek", "Rok", "Dyplom", "Miejscowość", "km", "Poziom", "Status", "Ostatni sygnał", "Data", "E-mail", "Telefon", "Następny krok"];
  const rows = getStudents().map((s) => [
    s.name, s.uni_name, s.field, s.year, s.grad_year, s.home, s.km, `${s.level} ${levelName(s.level)}`, s.status, s.last_title, s.last_date, s.email, s.phone, s.next_step,
  ]);
  const csv = "﻿" + [head, ...rows].map((r) => r.map(esc).join(";")).join("\r\n");
  return new Response(csv, {
    headers: { "Content-Type": "text/csv; charset=utf-8", "Content-Disposition": 'attachment; filename="indeks-warty.csv"' },
  });
}
