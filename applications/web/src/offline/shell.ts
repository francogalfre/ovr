import type { OfflineRequest, OfflineStrategy } from "@/offline/schema";

const SHELL_CACHE_PREFIX = "ovr-shell-";
const API_PATH_PREFIX = "/api/";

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
  if (requestUrl.origin !== origin || requestUrl.pathname.startsWith(API_PATH_PREFIX)) {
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
