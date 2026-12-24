import { createHash } from "node:crypto";
import type { Dirent } from "node:fs";
import { readdir, readFile, writeFile } from "node:fs/promises";
import { join, sep } from "node:path";

import type { Plugin } from "vite";

export const WORKER_FILE_NAME = "sw.js";

export const ON_DEMAND_CHUNK_NAME = "solids";

const SEGMENTER_CHUNK_NAME = "segmenter";
const MODEL_RUNTIME_NAME = "vision_wasm";

const HTML_FILE_NAME = "index.html";
const HTML_PATH = "/";
const SHELL_VERSION_MARKER = "__OVR_SHELL_VERSION__";
const SHELL_ASSETS_MARKER_PATTERN = /["'`]__OVR_SHELL_ASSETS__["'`]/u;
const SHELL_VERSION_LENGTH = 12;
const ON_DEMAND_PATH_PATTERN = new RegExp(
  `^(?:models/|room/|assets/(?:${ON_DEMAND_CHUNK_NAME}-|${SEGMENTER_CHUNK_NAME}-|${MODEL_RUNTIME_NAME}))`,
  "u",
);
const SHELL_FILE_EXTENSIONS = new Set([
  "css",
  "html",
  "ico",
  "js",
  "png",
  "svg",
  "webmanifest",
  "webp",
  "woff",
  "woff2",
]);

export function createOfflinePlugin(distributionDirectory: string): Plugin {
  return {
    name: "ovr-offline",
    apply: "build",
    async closeBundle() {
      const workerPath = join(distributionDirectory, WORKER_FILE_NAME);
      const workerSource = await readFile(workerPath, "utf8");
      const shellFiles = selectShellFiles(await listFiles(distributionDirectory, ""));
      const version = await hashShellFiles(distributionDirectory, shellFiles, workerSource);

      await writeFile(workerPath, fillWorkerSource(workerSource, shellFiles, version));
    },
  };
}

export function selectShellFiles(filePaths: readonly string[]): string[] {
  return filePaths.filter(isShellFile).toSorted();
}

export function fillWorkerSource(
  workerSource: string,
  shellFiles: readonly string[],
  version: string,
): string {
  const shellAssets = shellFiles.map((filePath) => JSON.stringify(createShellPath(filePath)));

  if (!SHELL_ASSETS_MARKER_PATTERN.test(workerSource)) {
    throw new Error("The offline worker has no place for the shell assets");
  }

  return workerSource
    .replaceAll(SHELL_VERSION_MARKER, version)
    .replace(SHELL_ASSETS_MARKER_PATTERN, () => shellAssets.join(","));
}

function createShellPath(filePath: string): string {
  return filePath === HTML_FILE_NAME ? HTML_PATH : `/${filePath}`;
}

function isShellFile(filePath: string): boolean {
  const extension = filePath.split(".").at(-1) ?? "";

  if (filePath === WORKER_FILE_NAME || ON_DEMAND_PATH_PATTERN.test(filePath)) {
    return false;
  }

  return SHELL_FILE_EXTENSIONS.has(extension);
}

async function listFiles(directory: string, relativeDirectory: string): Promise<string[]> {
  const entries = await readdir(join(directory, relativeDirectory), { withFileTypes: true });
  const filePaths = await Promise.all(
    entries.map((entry) => listEntryFiles(directory, relativeDirectory, entry)),
  );

  return filePaths.flat();
}

async function listEntryFiles(
  directory: string,
  relativeDirectory: string,
  entry: Dirent,
): Promise<string[]> {
  const relativePath = join(relativeDirectory, entry.name);

  if (entry.isDirectory()) {
    return listFiles(directory, relativePath);
  }

  return [relativePath.split(sep).join("/")];
}

async function hashShellFiles(
  distributionDirectory: string,
  shellFiles: readonly string[],
  workerSource: string,
): Promise<string> {
  const hash = createHash("sha256").update(workerSource);
  const contents = await Promise.all(
    shellFiles.map((filePath) => readFile(join(distributionDirectory, filePath))),
  );

  for (const [index, filePath] of shellFiles.entries()) {
    hash.update(filePath);
    hash.update(contents[index] ?? "");
  }

  return hash.digest("hex").slice(0, SHELL_VERSION_LENGTH);
}
