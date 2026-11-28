import type { NextConfig } from "next";

// EXPORT=1 buduje statyczną wersję (out/), z której scripts/inline.mjs robi jeden plik HTML do podglądu.
// Statyczny eksport nie obsługuje POST-ów, więc pomija pliki .ts w app/ (trasa /api/ai): AI działa tylko z serwerem.
const nextConfig: NextConfig = process.env.EXPORT
  ? { output: "export", images: { unoptimized: true }, pageExtensions: ["tsx"] }
  : { output: "standalone" };

export default nextConfig;
