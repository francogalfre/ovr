import { describe, expect, test } from "bun:test";

import { createRecordBuffer } from "@ovr/observability/buffer";
import { createObservability } from "@ovr/observability/logger";
import { EMPTY_LOG_CONTEXT } from "@ovr/observability/schema";
import type { Logger } from "@ovr/observability/schema";

import { createLiveEvents } from "@ovr/contracts/live/events";
import { createGeminiLiveEventHandler } from "@ovr/gemini/events/events";
import { createGeminiToolResults } from "@ovr/gemini/tools/results";
import type { JsonObject, LiveToolCall, LiveTranscript } from "@ovr/contracts/live/contract";

function createLogger(
  buffer: ReturnType<typeof createRecordBuffer>,
  isTextEnabled: boolean,
): Logger {
  return createObservability({
    sinks: [buffer],
    isEnabled: true,
    isTextEnabled,
    context: { ...EMPTY_LOG_CONTEXT, traceId: "trace-1" },
  })
    .logger("gemini")
    .child({ sessionId: "session-1" });
}

function createHandler(logger: Logger, received: string[]): (data: string) => void {
  const events = createLiveEvents();

  events.subscribe({
    transcript(transcript: LiveTranscript) {
      received.push(`transcript:${transcript.source}:${transcript.text}`);
    },
    toolCall(toolCall: LiveToolCall) {
      received.push(`tool:${toolCall.callId}:${toolCall.name}`);
    },
    error(error) {
      received.push(`error:${error.message}`);
    },
  });

  return createGeminiLiveEventHandler({
    events,
    logger,
    pendingToolNames: new Map(),
    isClosed: () => false,
    isClosing: () => false,
    reconnect() {
      received.push("reconnect");
    },
    rejectToolCall(malformedCall) {
      received.push(`rejected:${malformedCall.callId}`);
    },
    finishWithError(message) {
      received.push(`finished-error:${message}`);
    },
    finishClosed() {
      received.push("closed");
    },
  });
}

function feedTranscriptAndTool(handler: (data: string) => void): void {
  handler(
    JSON.stringify({
      event_type: "output.transcript.start",
      transcript_id: "transcript-1",
      source: "model",
    }),
  );
  handler(
    JSON.stringify({
      event_type: "output.transcript.delta",
      transcript_id: "transcript-1",
      transcription_type: "final",
      text: "Listo.",
    }),
  );
  handler(JSON.stringify({ event_type: "output.transcript.stop", transcript_id: "transcript-1" }));
  handler(
    JSON.stringify({
      event_type: "function_call",
      call_id: "call-1",
      name: "overlay",
      arguments: { items: [{ kind: "ring", target: "the screw" }] },
    }),
  );
  handler(
    JSON.stringify({
      event_type: "usage_update",
      usage: { input_tokens: 4, output_tokens: 3, total_tokens: 7 },
    }),
  );
}

describe("Gemini diagnostics wiring", () => {
  test("records transcripts, arguments and results locally when text is enabled", () => {
    const buffer = createRecordBuffer(50);
    const logger = createLogger(buffer, true);
    const received: string[] = [];
    const handler = createHandler(logger, received);

    feedTranscriptAndTool(handler);
    const records = buffer.getRecords();
    const serialized = JSON.stringify(records);

    expect(received).toContain("transcript:model:Listo.");
    expect(received).toContain("tool:call-1:overlay");
    expect(records).toEqual(
      expect.arrayContaining([
        expect.objectContaining({ event: "gemini.transcript.start" }),
        expect.objectContaining({ event: "gemini.transcript.stop" }),
        expect.objectContaining({ event: "gemini.usage" }),
      ]),
    );
    expect(serialized).toContain("Listo.");
    expect(serialized).toContain("the screw");
    expect(
      records.find((record) => record.kind === "log" && record.event === "gemini.function_call"),
    ).toMatchObject({ context: { traceId: "trace-1", sessionId: "session-1", callId: "call-1" } });
  });

  test("does not warn about step wrappers", () => {
    const buffer = createRecordBuffer(50);
    const handler = createHandler(createLogger(buffer, true), []);

    handler(JSON.stringify({ event_type: "step.start", index: 3, step: {} }));
    handler(JSON.stringify({ event_type: "step.stop", index: 3 }));

    expect(buffer.getRecords()).toEqual([]);
  });

  test("does not retain transcript text or tool arguments when text is disabled", () => {
    const buffer = createRecordBuffer(50);
    const logger = createLogger(buffer, false);
    const received: string[] = [];
    const handler = createHandler(logger, received);

    feedTranscriptAndTool(handler);
    const records = buffer.getRecords();
    const serialized = JSON.stringify(records);

    expect(received).toContain("transcript:model:Listo.");
    expect(received).toContain("tool:call-1:overlay");
    expect(records.length).toBeGreaterThan(0);
    expect(serialized).not.toContain("Listo.");
    expect(serialized).not.toContain("the screw");
    expect(
      records.some((record) => record.kind === "log" && record.event === "gemini.transcript"),
    ).toBe(false);
  });

  test("keeps the handler working with a disabled logger", () => {
    const buffer = createRecordBuffer(50);
    const logger = createObservability({ sinks: [buffer], isEnabled: false }).logger("gemini");
    const received: string[] = [];
    const handler = createHandler(logger, received);

    feedTranscriptAndTool(handler);

    expect(received).toContain("transcript:model:Listo.");
    expect(received).toContain("tool:call-1:overlay");
    expect(buffer.getRecords()).toEqual([]);
  });

  test("logs function results with call correlation and gates the result text", () => {
    const buffer = createRecordBuffer(50);
    const logger = createLogger(buffer, false);
    const sent: JsonObject[] = [];
    const results = createGeminiToolResults({
      sendEvent(event) {
        sent.push(event);
        return true;
      },
      pendingToolNames: new Map([["call-1", "overlay"]]),
      getIsClosed: () => false,
      getIsClosing: () => false,
      logger,
    });

    results.respondToTool("call-1", { drawn: ["call-1-ring-1"] });

    expect(sent).toEqual([
      {
        event_type: "function_result",
        call_id: "call-1",
        name: "overlay",
        is_error: false,
        result: { drawn: ["call-1-ring-1"] },
      },
    ]);
    const records = buffer.getRecords();
    const serialized = JSON.stringify(records);

    expect(
      records.find(
        (record) => record.kind === "log" && record.event === "gemini.function_result.sent",
      ),
    ).toMatchObject({ context: { traceId: "trace-1", sessionId: "session-1", callId: "call-1" } });
    expect(serialized).not.toContain('function_result"');
    expect(serialized).not.toContain("call-1-ring-1");
  });
});
