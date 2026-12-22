import type { OfflineRequest, OfflineStrategy } from "@/offline/schema";

const SHELL_CACHE_PREFIX = "ovr-shell-";
const WORKER_FILE_NAME = "sw.js";
const SHELL_FILE_EXTENSIONS = new Set([
  "css",
  "html",
  "ico",
  "js",
  "png",
  "svg",
  "webmanifest",
  "woff",
  "woff2",
]);

export function createCacheName(version: string): string {
  return `${SHELL_CACHE_PREFIX}${version}`;
}

export function selectOfflineStrategy(
  request: OfflineRequest,
  origin: string,
  shellAssets: readonly string[],
): OfflineStrategy | null {
  if (request.method !== "GET") {
    return null;
  }

  const requestUrl = new URL(request.url);
  if (requestUrl.origin !== origin) {
    return null;
  }

  if (request.mode === "navigate") {
    return "navigation";
  }

  return shellAssets.includes(requestUrl.pathname) ? "shell" : null;
}

export function findOutdatedCacheNames(
  cacheNames: readonly string[],
  currentCacheName: string,
): string[] {
  return cacheNames.filter(
    (cacheName) => cacheName.startsWith(SHELL_CACHE_PREFIX) && cacheName !== currentCacheName,
  );
}

export function buildShellAssetList(filePaths: readonly string[]): string[] {
  return filePaths
    .filter((filePath) => isShellFile(filePath))
    .map((filePath) => `/${filePath}`)
    .toSorted();
}

function isShellFile(filePath: string): boolean {
  const fileName = filePath.split("/").at(-1) ?? filePath;
  if (fileName === WORKER_FILE_NAME) {
    return false;
  }

  const extension = fileName.split(".").at(-1) ?? "";

  return SHELL_FILE_EXTENSIONS.has(extension);
}
