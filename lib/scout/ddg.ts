/**
 * Wyszukiwanie w DuckDuckGo (wersja HTML, bez klucza API). Używane tylko wtedy, gdy nie ma klucza Claude.
 * Przedstawia się uczciwie i nie obchodzi zabezpieczeń: jeśli DuckDuckGo odmówi, przebieg kończy się błędem.
 */

export type Hit = { url: string; title: string; snippet: string };

const UA = "ZmianaWarty-asystent/1.0 (wyszukiwanie wydarzen dla studentow, raz dziennie)";

export class Blocked extends Error {}

const ENT: Record<string, string> = { amp: "&", lt: "<", gt: ">", quot: '"', "#39": "'", "#x27": "'", nbsp: " " };
const text = (html: string) =>
  html.replace(/<[^>]+>/g, "").replace(/&(#x?[0-9a-f]+|[a-z]+);/gi, (m, e: string) => ENT[e.toLowerCase()]
    ?? (e[0] === "#" ? String.fromCodePoint(e[1] === "x" ? parseInt(e.slice(2), 16) : +e.slice(1)) : m)).replace(/\s+/g, " ").trim();

/** DuckDuckGo czasem podaje link przez przekierowanie //duckduckgo.com/l/?uddg=… */
function realUrl(href: string) {
  const h = href.replace(/&amp;/g, "&");
  const m = h.match(/[?&]uddg=([^&]+)/);
  return m ? decodeURIComponent(m[1]) : h.startsWith("//") ? `https:${h}` : h;
}

export async function searchDdg(query: string): Promise<Hit[]> {
  const res = await fetch("https://html.duckduckgo.com/html/", {
    method: "POST",
    headers: { "User-Agent": UA, "Content-Type": "application/x-www-form-urlencoded", "Accept-Language": "pl-PL,pl;q=0.9" },
    body: new URLSearchParams({ q: query, kl: "pl-pl" }),
    signal: AbortSignal.timeout(20000),
  });
  if (res.status === 403 || res.status === 429) throw new Blocked(`DuckDuckGo odmówił (HTTP ${res.status}).`);
  if (!res.ok) throw new Error(`DuckDuckGo: HTTP ${res.status}`);
  const html = await res.text();
  const hits: Hit[] = [];
  for (const block of html.split('class="result__body').slice(1)) {
    const a = block.match(/class="result__a"[^>]*href="([^"]+)"[^>]*>([\s\S]*?)<\/a>/);
    if (!a) continue;
    const s = block.match(/class="result__snippet"[^>]*>([\s\S]*?)<\/a>/);
    const url = realUrl(a[1]);
    if (!/^https?:\/\//.test(url) || /duckduckgo\.com\/y\.js/.test(url)) continue; // reklamy
    hits.push({ url, title: text(a[2]), snippet: s ? text(s[1]) : "" });
  }
  if (!hits.length && /anomaly|captcha/i.test(html)) throw new Blocked("DuckDuckGo odmówił automatycznych zapytań.");
  return hits;
}
