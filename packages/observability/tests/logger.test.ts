import { describe, expect, test } from "bun:test";

import { createObservability, NOOP_LOGGER } from "@ovr/observability/logger";
import { createRecordBuffer } from "@ovr/observability/buffer";
import { EMPTY_LOG_CONTEXT } from "@ovr/observability/schema";
import type { LogSink } from "@ovr/observability/schema";

import { createRecordingSink } from "@tests/fakes";

describe("createObservability", () => {
  test("writes structured, ordered and correlated log records", () => {
    let now = 1_000;
    const recording = createRecordingSink();
    const observability = createObservability({
      sinks: [recording.sink],
      clock: () => now,
      context: { traceId: "trace-1", sessionId: null, callId: null },
    });
    const logger = observability.logger("gemini").child({ sessionId: "session-1" });

    logger.info("gemini.connect.start", { model: "gemini-live-1" });
    now = 1_125;
    logger.child({ callId: "call-1" }).warn("overlay.failed", { reason: "invalid" });

    expect(recording.records).toHaveLength(2);
    expect(recording.records[0]).toMatchObject({
      kind: "log",
      elapsedInMilliseconds: 0,
      level: "info",
      scope: "gemini",
      event: "gemini.connect.start",
      context: { traceId: "trace-1", sessionId: "session-1", callId: null },
      fields: { model: "gemini-live-1" },
    });
    expect(recording.records[1]).toMatchObject({
      kind: "log",
      elapsedInMilliseconds: 125,
      level: "warn",
      scope: "gemini",
      context: { traceId: "trace-1", sessionId: "session-1", callId: "call-1" },
      fields: { reason: "invalid" },
    });
  });

  test("redacts all records before they reach sinks", () => {
    const recording = createRecordingSink();
    const logger = createObservability({
      sinks: [recording.sink],
      secrets: ["user-key"],
    }).logger("point");

    logger.info("point.fetch", {
      url: "https://example.com/models?key=query-secret-value&alt=json",
      headers: { authorization: "Bearer token", "x-goog-api-key": "user-key" },
      image: "AAAA",
      error: new Error("failed for user-key"),
    });

    const serialized = JSON.stringify(recording.records);

    expect(serialized).not.toContain("query-secret-value");
    expect(serialized).not.toContain("secret-token");
    expect(serialized).not.toContain("user-key");
    expect(serialized).not.toContain("AAAA");
    expect(recording.records[0]?.kind === "log" && recording.records[0].fields.url).toContain(
      "alt=json",
    );
  });

  test("is a no-op when disabled and retains no text", () => {
    const recording = createRecordingSink();
    const disabled = createObservability({
      sinks: [recording.sink],
      isEnabled: false,
      isTextEnabled: true,
    }).logger("gemini");
    const span = disabled.span("gemini.connect");

    disabled.info("gemini.transcript", { text: "secret transcript" });
    disabled.diagnostic("gemini.transcript", { text: "secret transcript" });
    span.end({ text: "secret transcript" });
    span.fail(new Error("failure"));

    expect(disabled.isEnabled).toBe(false);
    expect(disabled.isTextEnabled).toBe(false);
    expect(span.isEnabled).toBe(false);
    expect(recording.records).toEqual([]);
    expect(NOOP_LOGGER.isEnabled).toBe(false);
  });

  test("does not retain diagnostic text when local text is disabled", () => {
    const recording = createRecordingSink();
    const logger = createObservability({
      sinks: [recording.sink],
      isEnabled: true,
      isTextEnabled: false,
    }).logger("gemini");

    logger.diagnostic("gemini.transcript", { text: "private transcript" });
    logger.info("gemini.connected", { sessionId: "session-1" });
    const span = logger.span("gemini.connect");
    span.diagnostic("overlay.arguments", { text: "private args" });
    span.end();

    expect(logger.isTextEnabled).toBe(false);
    expect(recording.records).toHaveLength(3);
    expect(JSON.stringify(recording.records)).not.toContain("private");
  });

  test("contains sink failures and keeps delivering to healthy sinks", () => {
    const healthy = createRecordingSink();
    const throwingSink: LogSink = {
      write() {
        throw new Error("sink failed");
      },
    };
    const logger = createObservability({
      sinks: [throwingSink, healthy.sink],
      clock: () => 100,
    }).logger("gemini");

    expect(() => logger.info("gemini.event", { ok: true })).not.toThrow();
    const span = logger.span("gemini.connect");
    expect(() => span.end({ status: 200 })).not.toThrow();
    expect(healthy.records).toHaveLength(3);
  });

  test("contains throwing clocks and keep spans usable", () => {
    const recording = createRecordingSink();
    const logger = createObservability({
      sinks: [recording.sink],
      clock: () => {
        throw new Error("clock failed");
      },
    }).logger("gemini");

    expect(() => logger.info("gemini.event")).not.toThrow();
    expect(() => logger.span("gemini.connect").end()).not.toThrow();
    expect(recording.records).toHaveLength(3);
  });

  test("registers secrets at runtime and applies them to later records", () => {
    const recording = createRecordingSink();
    const observability = createObservability({ sinks: [recording.sink] });

    observability.addSecret("arbitrary-secret-value");
    observability
      .logger("point")
      .info("point.failure", { message: "network error for arbitrary-secret-value" });

    expect(JSON.stringify(recording.records)).not.toContain("arbitrary-secret-value");
  });

  test("writes diagnostics only when text is enabled and keeps them in the buffer", () => {
    const buffer = createRecordBuffer(10);
    const logger = createObservability({
      sinks: [buffer],
      isEnabled: true,
      isTextEnabled: true,
      context: EMPTY_LOG_CONTEXT,
    }).logger("gemini");

    logger.diagnostic("gemini.transcript", { source: "model", text: "Listo." });

    expect(buffer.getRecords()).toHaveLength(1);
    expect(buffer.getRecords()[0]).toMatchObject({
      event: "gemini.transcript",
      fields: { source: "model", text: "Listo." },
    });
  });
});
