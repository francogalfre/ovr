import type { OfflineFetchEvent, OfflineWorkerEvent, OfflineWorkerScope } from "@/offline/schema";
import { createCacheName, findOutdatedCacheNames, selectOfflineStrategy } from "@/offline/shell";

declare const self: OfflineWorkerScope;

const SHELL_VERSION = "__OVR_SHELL_VERSION__";
const SHELL_ASSETS: readonly string[] = ["__OVR_SHELL_ASSETS__"];
const CACHE_NAME = createCacheName(SHELL_VERSION);
const SHELL_HTML_PATH = "/";
const NAVIGATION_TIMEOUT_IN_MILLISECONDS = 4000;

self.addEventListener("install", handleInstall);
self.addEventListener("activate", handleActivate);
self.addEventListener("fetch", handleFetch);

function handleInstall(event: OfflineWorkerEvent): void {
  event.waitUntil(installShell());
}

async function installShell(): Promise<void> {
  const cache = await caches.open(CACHE_NAME);

  await cache.addAll([...SHELL_ASSETS]);
}

function handleActivate(event: OfflineWorkerEvent): void {
  event.waitUntil(removeOutdatedCaches());
}

async function removeOutdatedCaches(): Promise<void> {
  const cacheNames = await caches.keys();
  const outdatedCacheNames = findOutdatedCacheNames(cacheNames, CACHE_NAME);

  await Promise.all(outdatedCacheNames.map((cacheName) => caches.delete(cacheName)));
}

function handleFetch(event: OfflineFetchEvent): void {
  const strategy = selectOfflineStrategy(event.request, self.location.origin, SHELL_ASSETS);
  if (strategy === null) {
    return;
  }

  if (strategy === "navigation") {
    event.respondWith(answerNavigation(event.request));

    return;
  }

  event.respondWith(answerShellRequest(event.request));
}

async function answerNavigation(request: Request): Promise<Response> {
  const cachedPage = await readCachedResponse(SHELL_HTML_PATH);

  if (cachedPage === undefined) {
    return fetch(request);
  }

  const networkPage = fetch(request).catch(() => cachedPage);

  return Promise.race([networkPage, waitForCachedPage(cachedPage)]);
}

function waitForCachedPage(cachedPage: Response): Promise<Response> {
  return new Promise((resolve) => {
    setTimeout(() => resolve(cachedPage), NAVIGATION_TIMEOUT_IN_MILLISECONDS);
  });
}

async function answerShellRequest(request: Request): Promise<Response> {
  const cachedResponse = await readCachedResponse(request);
  if (cachedResponse !== undefined) {
    return cachedResponse;
  }

  return fetch(request);
}

async function readCachedResponse(shellResource: RequestInfo): Promise<Response | undefined> {
  const cache = await caches.open(CACHE_NAME);

  return cache.match(shellResource);
}
