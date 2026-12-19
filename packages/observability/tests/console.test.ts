import { describe, expect, test } from "bun:test";

import { createConsoleSink, formatRecord } from "@ovr/observability/console";
import { createObservability } from "@ovr/observability/logger";
import type { LogRecord, SpanRecord } from "@ovr/observability/schema";

const LOG_RECORD: LogRecord = {
  kind: "log",
  timestamp: "2026-12-19T00:00:00.000Z",
  elapsedInMilliseconds: 12,
  level: "info",
  scope: "gemini",
  event: "gemini.transcript",
  context: { traceId: "trace-1", sessionId: "session-1", callId: null },
  fields: { source: "model", text: "Listo." },
};

const SPAN_RECORD: SpanRecord = {
  kind: "span",
  phase: "end",
  spanId: "span-7",
  parentSpanId: "span-3",
  timestamp: "2026-12-19T00:00:00.000Z",
  startedAt: "2026-12-19T00:00:00.000Z",
  elapsedInMilliseconds: 45,
  scope: "overlay",
  name: "overlay.tool",
  status: "ok",
  context: { traceId: "trace-1", sessionId: "session-1", callId: "call-1" },
  fields: { drawnCount: 1 },
};

const SPAN_START_RECORD: SpanRecord = {
  ...SPAN_RECORD,
  phase: "start",
  parentSpanId: null,
  elapsedInMilliseconds: 0,
  status: "running",
  fields: { callId: "call-1" },
};

describe("console sink", () => {
  test("formats ordered log lines with a visible scope prefix and elapsed milliseconds", () => {
    const line = formatRecord(LOG_RECORD);

    expect(line).toContain("[gemini]");
    expect(line).toContain("+12ms");
    expect(line).toContain("INFO");
    expect(line).toContain("gemini.transcript");
    expect(line).toContain("trace=trace-1");
    expect(line).toContain("session=session-1");
    expect(line).toContain('{"source":"model","text":"Listo."}');
  });

  test("formats span lines with name, duration, status and call correlation", () => {
    const line = formatRecord(SPAN_RECORD);

    expect(line).toContain("[overlay]");
    expect(line).toContain("SPAN");
    expect(line).toContain("overlay.tool");
    expect(line).toContain("45ms");
    expect(line).toContain("OK");
    expect(line).toContain("call=call-1");
    expect(line).toContain("span=span-7");
    expect(line).toContain("parent=span-3");
  });

  test("formats span starts clearly with their span id", () => {
    const line = formatRecord(SPAN_START_RECORD);

    expect(line).toContain("[overlay]");
    expect(line).toContain("SPAN");
    expect(line).toContain("overlay.tool");
    expect(line).toContain("START");
    expect(line).toContain("span=span-7");
    expect(line).not.toContain("parent=");
  });

  test("writes lines through the writer and contains writer failures", () => {
    const lines: string[] = [];
    const logger = createObservability({
      sinks: [
        createConsoleSink({
          writeLine(line) {
            lines.push(line);
          },
        }),
      ],
    }).logger("gemini");

    logger.info("gemini.connected", { ok: true });
    expect(lines).toHaveLength(1);
    expect(lines[0]).toContain("[gemini]");

    const brokenLogger = createObservability({
      sinks: [
        createConsoleSink({
          writeLine() {
            throw new Error("writer failed");
          },
        }),
      ],
    }).logger("gemini");

    expect(() => brokenLogger.info("gemini.connected")).not.toThrow();
  });
});
