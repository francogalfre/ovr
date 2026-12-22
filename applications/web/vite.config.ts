import { createHash } from "node:crypto";
import type { Dirent } from "node:fs";
import { readdir, readFile, writeFile } from "node:fs/promises";
import { join, sep } from "node:path";
import { fileURLToPath } from "node:url";

import babel from "@rolldown/plugin-babel";
import tailwindcss from "@tailwindcss/vite";
import react, { reactCompilerPreset } from "@vitejs/plugin-react";
import { defineConfig } from "vite";
import type { Plugin } from "vite";

import { buildShellAssetList } from "@ovr/web/offline/shell";

const SOURCE_DIRECTORY = fileURLToPath(new URL("src", import.meta.url));
const DISTRIBUTION_DIRECTORY = fileURLToPath(new URL("dist", import.meta.url));
const HTML_ENTRY = fileURLToPath(new URL("index.html", import.meta.url));
const WORKER_ENTRY = fileURLToPath(new URL("src/offline/service.ts", import.meta.url));
const EDGE_URL = "http://localhost:8787";
const WORKER_ENTRY_NAME = "worker";
const WORKER_FILE_NAME = "sw.js";
const SHELL_VERSION_MARKER = "__OVR_SHELL_VERSION__";
const SHELL_ASSETS_MARKER = "__OVR_SHELL_ASSETS__";
const SHELL_VERSION_LENGTH = 12;

function createOfflinePlugin(): Plugin {
  return {
    name: "ovr-offline",
    apply: "build",
    async closeBundle() {
      const filePaths = await listFiles(DISTRIBUTION_DIRECTORY, "");
      const shellAssets = buildShellAssetList(filePaths);
      const workerSource = await readFile(join(DISTRIBUTION_DIRECTORY, WORKER_FILE_NAME), "utf8");
      const version = await hashShellFiles(DISTRIBUTION_DIRECTORY, shellAssets, workerSource);

      await writeOfflineWorker(workerSource, shellAssets, version);
    },
  };
}

async function listFiles(directory: string, relativeDirectory: string): Promise<string[]> {
  const entries = await readdir(join(directory, relativeDirectory), { withFileTypes: true });
  const filePaths = await Promise.all(
    entries.map((entry) => listEntryFiles(directory, relativeDirectory, entry)),
  );

  return filePaths.flat();
}

function listEntryFiles(
  directory: string,
  relativeDirectory: string,
  entry: Dirent,
): Promise<string[]> {
  const relativePath = join(relativeDirectory, entry.name);
  if (entry.isDirectory()) {
    return listFiles(directory, relativePath);
  }

  return Promise.resolve([relativePath.split(sep).join("/")]);
}

async function hashShellFiles(
  distributionDirectory: string,
  shellAssets: readonly string[],
  workerSource: string,
): Promise<string> {
  const hash = createHash("sha256");
  const files = await Promise.all(
    shellAssets.map(async (assetPath) => ({
      assetPath,
      contents: await readFile(join(distributionDirectory, assetPath)),
    })),
  );

  hash.update(workerSource);
  for (const assetFile of files) {
    hash.update(assetFile.assetPath);
    hash.update(assetFile.contents);
  }

  return hash.digest("hex").slice(0, SHELL_VERSION_LENGTH);
}

async function writeOfflineWorker(
  workerSource: string,
  shellAssets: readonly string[],
  version: string,
): Promise<void> {
  const workerPath = join(DISTRIBUTION_DIRECTORY, WORKER_FILE_NAME);
  const escapedAssets = escapeJavaScriptString(JSON.stringify(shellAssets));
  const output = workerSource
    .replaceAll(SHELL_VERSION_MARKER, version)
    .replaceAll(SHELL_ASSETS_MARKER, escapedAssets);

  await writeFile(workerPath, output);
}

function escapeJavaScriptString(serializedValue: string): string {
  return JSON.stringify(serializedValue).slice(1, -1);
}

export default defineConfig({
  plugins: [
    react(),
    babel({ presets: [reactCompilerPreset()] }),
    tailwindcss(),
    createOfflinePlugin(),
  ],
  resolve: { alias: { "@": SOURCE_DIRECTORY } },
  server: { proxy: { "/api": EDGE_URL } },
  build: {
    rollupOptions: {
      input: { main: HTML_ENTRY, worker: WORKER_ENTRY },
      output: {
        entryFileNames: (chunk) =>
          chunk.name === WORKER_ENTRY_NAME ? WORKER_FILE_NAME : "assets/[name]-[hash].js",
      },
    },
  },
});
