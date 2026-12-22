export function waitFor(isDone: () => boolean): Promise<void> {
  return new Promise((resolve, reject) => {
    const startedAt = Date.now();

    function check(): void {
      if (isDone()) {
        resolve();
        return;
      }

      if (Date.now() - startedAt > 2_000) {
        reject(new Error("Timed out waiting for condition"));
        return;
      }

      globalThis.setTimeout(check, 1);
    }

    check();
  });
}
