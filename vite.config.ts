import { svelte } from "@sveltejs/vite-plugin-svelte"
import { VitePWA } from "vite-plugin-pwa"
import { defineConfig } from "vitest/config"
import pkg from "./package.json" with { type: "json" }

export default defineConfig({
  // GitHub Pages serves the app from /slackmngr/, so links must be relative.
  base: "./",
  define: { __APP_VERSION__: JSON.stringify(pkg.version) },
  build: { target: "safari15", outDir: "build" },
  plugins: [
    svelte(),
    VitePWA({
      strategies: "injectManifest",
      srcDir: "src",
      // Installed copies check this exact file for updates. Don't rename it.
      filename: "service-worker.ts",
      injectRegister: false,
      manifest: false,
      injectManifest: {
        globPatterns: ["**/*.{html,js,css,woff2,json,png,ico}"],
      },
    }),
  ],
  test: { include: ["tests/**/*.test.ts"] },
})
