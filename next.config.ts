import type { NextConfig } from "next";

// EXPORT=1 buduje statyczną wersję (out/), z której scripts/inline.mjs robi jeden plik HTML do podglądu.
const nextConfig: NextConfig = process.env.EXPORT ? { output: "export", images: { unoptimized: true } } : { output: "standalone" };

export default nextConfig;
