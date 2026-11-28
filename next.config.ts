import type { NextConfig } from "next";

// EXPORT=1 buduje statyczną wersję (out/), z której scripts/inline.mjs robi jeden plik HTML do podglądu.
// Pliki *.server.ts (API asystenta, agentów AI i harmonogram) działają tylko na serwerze, więc eksport je pomija.
const nextConfig: NextConfig = process.env.EXPORT
  ? { output: "export", images: { unoptimized: true }, pageExtensions: ["tsx", "ts"] }
  : { output: "standalone", pageExtensions: ["server.ts", "tsx", "ts"] };

export default nextConfig;
