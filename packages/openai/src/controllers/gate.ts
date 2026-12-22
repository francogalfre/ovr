import type { StartGate } from "@ovr/openai/controllers/schema";

export function createStartGate(timeoutInMilliseconds: number): StartGate {
  const { promise, resolve, reject } = Promise.withResolvers<void>();
  const timeoutId = globalThis.setTimeout(() => {
    reject(new Error("OpenAI Live did not start in time (start_timeout)"));
  }, timeoutInMilliseconds);

  return {
    started: promise,
    open() {
      globalThis.clearTimeout(timeoutId);
      resolve();
    },
    fail(error) {
      globalThis.clearTimeout(timeoutId);
      reject(error);
    },
  };
}
