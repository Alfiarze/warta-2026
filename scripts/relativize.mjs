// Po `EXPORT=1 next build`: zamienia ścieżki /_next/ na względne, żeby out/ działał z dowolnego podkatalogu (np. podgląd jako Artifact).
import fs from "node:fs";
import path from "node:path";

const out = path.resolve(process.argv[2] ?? "out");
const html = path.join(out, "index.html");
let s = fs.readFileSync(html, "utf8");
s = s.replace(/(?<![.\w])\/_next\//g, "./_next/").replace(/href="\/favicon\.ico[^"]*"/g, 'href="./favicon.ico"');
fs.writeFileSync(html, s);

const chunks = path.join(out, "_next/static/chunks");
for (const f of fs.readdirSync(chunks)) {
  const p = path.join(chunks, f);
  let c = fs.readFileSync(p, "utf8");
  const before = c;
  if (f.endsWith(".js")) c = c.replace(/"\/_next\/"/g, '"./_next/"');
  if (f.endsWith(".css")) c = c.replace(/url\(\/_next\/static\/media\//g, "url(../media/");
  if (c !== before) fs.writeFileSync(p, c);
}
for (const f of ["404.html", "_not-found.html", "_not-found", "index.txt", "__next.__PAGE__.txt", "__next._full.txt", "__next._tree.txt", "_not-found.txt"]) {
  fs.rmSync(path.join(out, f), { recursive: true, force: true });
}
console.log("ok", fs.readdirSync(out));
