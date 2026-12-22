import { describe, expect, test } from "bun:test";

import { createRecordBuffer } from "@ovr/observability/buffer";
import { createObservability } from "@ovr/observability/logger";
import { createLiveSession } from "@ovr/live/session/factory";

function createRecorder() {
  const buffer = createRecordBuffer(50);
  const observability = createObservability({ sinks: [buffer], isEnabled: true });
  const logger = observability.logger("test");
  return {
    buffer,
    logger,
    events(): string[] {
      const events: string[] = [];
      for (const record of buffer.getRecords()) {
        if (record.kind === "log") {
          events.push(record.event);
        }
      }
      return events;
    },
  };
}

describe("createLiveSession", () => {
  test("creates a Gemini session by default and an OpenAI session when selected", () => {
    const shared = {
      apiKey: "test-key",
      language: "es-AR",
      systemInstruction: "Be helpful.",
      backendInstruction: "Use the tools.",
      tools: [],
    };
    const gemini = createRecorder();
    const geminiSession = createLiveSession({
      ...shared,
      provider: "gemini",
      logger: gemini.logger,
    });
    expect(gemini.events()).toContain("gemini.session.create");
    expect(geminiSession.connect).toBeFunction();

    const openai = createRecorder();
    const openaiSession = createLiveSession({
      ...shared,
      provider: "openai",
      logger: openai.logger,
    });
    expect(openai.events()).toContain("openai.session.create");
    expect(openaiSession.connect).toBeFunction();
  });
});
