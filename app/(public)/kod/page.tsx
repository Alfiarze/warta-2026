import { connection } from "next/server";
import { getEvent } from "@/lib/data";
import { longDate } from "@/lib/format";
import { baseUrl } from "@/lib/url";
import Qr from "@/components/Qr";

export const metadata = { title: "Zeskanuj i dołącz · Powrót do Warty" };

export default async function Kod({ searchParams }: { searchParams: Promise<{ e?: string }> }) {
  await connection();
  const { e } = await searchParams;
  const ev = e ? getEvent(Number(e)) : undefined;
  const url = `${await baseUrl()}/zapis${ev ? `?e=${ev.id}` : ""}`;
  return (
    <section className="kod">
      <span className="m-tag">{ev ? `${ev.title} · ${longDate(ev.date)}` : "Program dla studentów i maturzystów"}</span>
      <h1>Zeskanuj i dołącz do programu<br />„Powrót do Warty”</h1>
      <Qr url={url} size={340} />
      <p>{url.replace(/^https?:\/\//, "")}</p>
    </section>
  );
}
