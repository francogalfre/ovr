export function findBrowserStorage(): Storage | null {
  try {
    const browserStorage: Storage | undefined = globalThis.localStorage;

    return browserStorage ?? null;
  } catch {
    return null;
  }
}
