import { fileURLToPath } from "node:url";

import babel from "@rolldown/plugin-babel";
import tailwindcss from "@tailwindcss/vite";
import react, { reactCompilerPreset } from "@vitejs/plugin-react";
import { defineConfig } from "vite";

const SOURCE_DIRECTORY = fileURLToPath(new URL("src", import.meta.url));
const EDGE_URL = "http://localhost:8787";

export default defineConfig({
  plugins: [react(), babel({ presets: [reactCompilerPreset()] }), tailwindcss()],
  resolve: { alias: { "@": SOURCE_DIRECTORY } },
  server: { proxy: { "/api": EDGE_URL } },
});
