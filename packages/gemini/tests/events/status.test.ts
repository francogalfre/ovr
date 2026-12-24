import { describe, expect, test } from "bun:test";

import { NOOP_LOGGER } from "@ovr/observability/logger";

import { createLiveEvents } from "@ovr/contracts/live/events";
import { createGeminiLiveEventHandler } from "@ovr/gemini/events/events";

describe("a Gemini error event", () => {
  test("keeps its code in the message", () => {
    const failures: string[] = [];
    const handle = createGeminiLiveEventHandler({
      events: createLiveEvents(),
      logger: NOOP_LOGGER,
      pendingToolNames: new Map(),
      isClosed: () => false,
      isClosing: () => false,
      reconnect: () => undefined,
      rejectToolCall: () => undefined,
      finishWithError: (message) => failures.push(message),
      finishClosed: () => undefined,
    });

    handle(JSON.stringify({ event_type: "error", error: { code: 429, message: "Slow down" } }));

    expect(failures).toEqual(["Slow down (429)"]);
  });
});
