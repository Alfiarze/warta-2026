import { notFound } from "next/navigation";
import { connection } from "next/server";
import { rate } from "../../../actions";
import { getStudentByMentorToken } from "@/lib/data";

export const metadata = { title: "Ocena praktyki · Powrót do Warty" };

export default async function Ocena({ params, searchParams }: { params: Promise<{ token: string }>; searchParams: Promise<{ ok?: string }> }) {
  await connection();
  const { token } = await params;
  const { ok } = await searchParams;
  const s = getStudentByMentorToken(token);
  if (!s) notFound();

  if (ok) {
    return (
      <section className="m-card stack">
        <span className="m-tag">Zapisane ✓</span>
        <h1 className="m-h1">Dziękujemy. Ocena {ok}/5 trafiła do kadr.</h1>
        <p className="m-p">{Number(ok) >= 4 ? `${s.name} dostanie propozycję tematu pracy z zakładu.` : "Kadry porozmawiają ze studentem o dalszych krokach."}</p>
      </section>
    );
  }

  return (
    <>
      <section className="m-hero">
        <span className="m-tag">Ocena praktyki · 10 sekund</span>
        <h1 className="m-h1">Jak oceniasz praktykę: {s.name}?</h1>
        <p className="m-p">{[s.field, s.uni_name, s.year_label].filter(Boolean).join(" · ")}</p>
      </section>
      <form action={rate} className="m-card m-form">
        <input type="hidden" name="token" value={token} />
        <label>Twoje imię i dział<input type="text" name="who" defaultValue={s.mentor} placeholder="np. Tomasz, produkcja" /></label>
        <label>Komentarz (opcjonalnie)<textarea name="note" rows={2} placeholder="np. Samodzielny, chce wrócić na lato" /></label>
        <div className="scores" role="group" aria-label="Ocena od 1 do 5">
          {[1, 2, 3, 4, 5].map((n) => (
            <button key={n} type="submit" name="score" value={n} className={`score s${n}`}>{n}</button>
          ))}
        </div>
        <span className="xs muted" style={{ textAlign: "center" }}>1 = nie polecam · 5 = chcę go w zespole</span>
      </form>
    </>
  );
}
