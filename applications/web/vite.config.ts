import { fileURLToPath } from "node:url";

import babel from "@rolldown/plugin-babel";
import tailwindcss from "@tailwindcss/vite";
import react, { reactCompilerPreset } from "@vitejs/plugin-react";
import { defineConfig } from "vite";

import { createOfflinePlugin, WORKER_FILE_NAME } from "@ovr/web/offline/plugin";

const SOURCE_DIRECTORY = fileURLToPath(new URL("src", import.meta.url));
const DISTRIBUTION_DIRECTORY = fileURLToPath(new URL("dist", import.meta.url));
const HTML_ENTRY = fileURLToPath(new URL("index.html", import.meta.url));
const WORKER_ENTRY = fileURLToPath(new URL("src/offline/service.ts", import.meta.url));
const EDGE_URL = "http://localhost:8787";
const WORKER_ENTRY_NAME = "offline";

export default defineConfig({
  plugins: [
    react(),
    babel({ presets: [reactCompilerPreset()] }),
    tailwindcss(),
    createOfflinePlugin(DISTRIBUTION_DIRECTORY),
  ],
  resolve: { alias: { "@": SOURCE_DIRECTORY } },
  server: { proxy: { "/api": EDGE_URL } },
  build: {
    rollupOptions: {
      input: { main: HTML_ENTRY, [WORKER_ENTRY_NAME]: WORKER_ENTRY },
      output: {
        entryFileNames: (chunk) =>
          chunk.name === WORKER_ENTRY_NAME ? WORKER_FILE_NAME : "assets/[name]-[hash].js",
      },
    },
  },
});
