import { connection } from "next/server";
import Forecast from "@/components/Forecast";
import { RETIREMENTS } from "@/lib/constants";
import { getStudents, upcoming } from "@/lib/data";
import { academicYear } from "@/lib/format";

export default async function Prognoza() {
  await connection();
  const students = getStudents().map((s) => ({ id: s.id, name: s.name, level: s.level, km: s.km, grad_year: s.grad_year, uni_short: s.uni_short, home: s.home }));
  const events = upcoming().map((e) => ({ id: e.id, title: e.title, date: e.date, place: e.place, type: e.type }));
  const peak = RETIREMENTS.reduce((a, b) => (b[1] > a[1] ? b : a))[0];

  return (
    <>
      <div className="head">
        <div>
          <span className="kicker">Średnia wieku w zakładzie: 56 lat</span>
          <h1 className="h1">Kiedy zabraknie inżynierów i kto ich zastąpi</h1>
          <span style={{ color: "var(--ink-2)", maxWidth: 760 }}>
            Każdy rok na osi to rocznik, który wtedy kończy studia. Dzisiejsi maturzyści obronią dyplom właśnie w szczycie odejść.
          </span>
        </div>
      </div>
      <Forecast students={students} events={events} academicYear={academicYear()} initialYear={peak} />
    </>
  );
}
