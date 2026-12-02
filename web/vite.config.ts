import { defineConfig } from "vite";
import { readFileSync } from "node:fs";
const manifest = JSON.parse(readFileSync(new URL("./public/manifest.json", import.meta.url), "utf8"));
export default defineConfig({
  define: { __LAB_BUILD_MANIFEST__: JSON.stringify(manifest) },
  base: "/bayesian-inference/",
  server: { port: 4173 },
  preview: { port: 4173 },
  build: { chunkSizeWarningLimit: 1500 },
});
