import { describe, expect, test } from "bun:test";

import { CONNECTION_RETRY_DELAY_IN_MILLISECONDS, sendOnceMore } from "@ovr/contracts/live/retry";

function createFlakySend(failures: readonly Error[]) {
  const waiting = [...failures];
  let attemptCount = 0;

  return {
    countAttempts: () => attemptCount,
    send: async (): Promise<string> => {
      attemptCount += 1;

      const failure = waiting.shift();

      if (failure !== undefined) {
        throw failure;
      }

      return "answer";
    },
  };
}

function createOptions() {
  const waits: number[] = [];

  return {
    waits,
    signal: new AbortController().signal,
    wait: async (milliseconds: number): Promise<void> => {
      waits.push(milliseconds);
    },
  };
}

describe("sendOnceMore", () => {
  test.each([
    new TypeError("Failed to fetch"),
    new SyntaxError("Unexpected token"),
    new Error("Gemini session failed (status 503)"),
    new Error("OpenAI returned an invalid answer"),
  ])("tries once more after %p", async (failure) => {
    const flaky = createFlakySend([failure]);
    const options = createOptions();

    expect(await sendOnceMore(flaky.send, options)).toBe("answer");
    expect(flaky.countAttempts()).toBe(2);
    expect(options.waits).toEqual([CONNECTION_RETRY_DELAY_IN_MILLISECONDS]);
  });

  test.each([
    "Gemini rejected the API key (invalid_api_key, status 401)",
    "Gemini session failed (rate_limited, status 429)",
    "Gemini rejected the request (status 403)",
  ])("never retries %p", async (message) => {
    const flaky = createFlakySend([new Error(message)]);

    await expect(sendOnceMore(flaky.send, createOptions())).rejects.toThrow(message);
    expect(flaky.countAttempts()).toBe(1);
  });

  test("gives up after the second failure", async () => {
    const flaky = createFlakySend([new TypeError("first"), new TypeError("second")]);

    await expect(sendOnceMore(flaky.send, createOptions())).rejects.toThrow("second");
    expect(flaky.countAttempts()).toBe(2);
  });

  test("does not retry once the whole start is out of time", async () => {
    const flaky = createFlakySend([new TypeError("network")]);
    const controller = new AbortController();

    controller.abort();

    await expect(
      sendOnceMore(flaky.send, { ...createOptions(), signal: controller.signal }),
    ).rejects.toThrow("network");
    expect(flaky.countAttempts()).toBe(1);
  });
});
