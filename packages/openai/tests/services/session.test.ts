import { describe, expect, test } from "bun:test";

import { NOOP_LOGGER } from "@ovr/observability/logger";

import { createOpenAISession } from "@ovr/openai/services/session";

function createFetch(responses: ReadonlyArray<() => Response>) {
  const waiting = [...responses];
  let attemptCount = 0;

  return {
    countAttempts: () => attemptCount,
    fetch: Object.assign(
      async (): Promise<Response> => {
        attemptCount += 1;

        return waiting.shift()?.() ?? Response.json({ transport: { sdp: "answer" } });
      },
      { preconnect: (): void => undefined },
    ),
  };
}

function open(fetcher: typeof fetch): Promise<string> {
  return createOpenAISession({
    fetch: fetcher,
    apiKey: "sk-test",
    offerSdp: "offer",
    configuration: {},
    signal: new AbortController().signal,
    logger: NOOP_LOGGER,
  });
}

describe("createOpenAISession", () => {
  test("connects on the second try after a server failure", async () => {
    const fake = createFetch([() => new Response(null, { status: 502 })]);

    expect(await open(fake.fetch)).toBe("answer");
    expect(fake.countAttempts()).toBe(2);
  });

  test("never sends a rejected key twice", async () => {
    const fake = createFetch([() => new Response(null, { status: 401 })]);

    await expect(open(fake.fetch)).rejects.toThrow("401");
    expect(fake.countAttempts()).toBe(1);
  });
});

describe("a session OpenAI hides from the browser", () => {
  test("is reported as unreachable, as for a wrong key without CORS headers", async () => {
    const fetcher = Object.assign(
      async (): Promise<Response> => {
        throw new TypeError("Failed to fetch");
      },
      { preconnect: (): void => undefined },
    );

    await expect(open(fetcher)).rejects.toThrow("unreachable");
  });
});
