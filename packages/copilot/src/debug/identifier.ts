const FALLBACK_SUFFIX_RANGE = 1_000_000;

export function createDebugIdentifier(): string {
  try {
    return globalThis.crypto.randomUUID();
  } catch {
    const suffix = Math.floor(Math.random() * FALLBACK_SUFFIX_RANGE);
    return `debug-${Date.now()}-${suffix}`;
  }
}
