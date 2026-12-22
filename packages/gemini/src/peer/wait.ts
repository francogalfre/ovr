import type { SettlementRequest } from "@ovr/gemini/peer/schema";

export function waitForSettlement(request: SettlementRequest): Promise<void> {
  return new Promise((resolve, reject) => {
    const listeners = new AbortController();
    const timeoutId = globalThis.setTimeout(
      () => settle(new Error(request.timeoutMessage)),
      request.timeoutInMilliseconds,
    );

    function settle(failure: Error | null): void {
      globalThis.clearTimeout(timeoutId);
      listeners.abort();

      if (failure === null) {
        resolve();
        return;
      }

      reject(failure);
    }

    request.subscribe(settle, listeners.signal);
  });
}
