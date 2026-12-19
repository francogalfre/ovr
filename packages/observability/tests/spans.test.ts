import { describe, expect, test } from "bun:test";

import { createRecordBuffer } from "@ovr/observability/buffer";
import { createObservability } from "@ovr/observability/logger";

import { createRecordingSink } from "@tests/fakes";

describe("observability spans", () => {
  test("records spans with elapsed milliseconds and correlation on end, fail and cancel", () => {
    let now = 2_000;
    const recording = createRecordingSink();
    const logger = createObservability({
      sinks: [recording.sink],
      clock: () => now,
      context: { traceId: "trace-2", sessionId: "session-2", callId: null },
    })
      .logger("overlay")
      .child({ callId: "call-2" });

    const okSpan = logger.span("overlay.tool", { targetCount: 2 });
    now = 2_040;
    okSpan.end({ drawnCount: 1 });
    const failedSpan = logger.span("overlay.capture");
    now = 2_100;
    failedSpan.fail(new Error("camera unavailable"));
    const cancelledSpan = logger.span("overlay.points");
    now = 2_130;
    cancelledSpan.cancel({ reason: "closed" });
    okSpan.end({ ignored: true });

    expect(recording.records).toHaveLength(6);
    expect(recording.records[0]).toMatchObject({
      kind: "span",
      phase: "start",
      scope: "overlay",
      name: "overlay.tool",
      elapsedInMilliseconds: 0,
      status: "running",
      context: { traceId: "trace-2", sessionId: "session-2", callId: "call-2" },
      fields: { targetCount: 2 },
    });
    expect(recording.records[1]).toMatchObject({
      kind: "span",
      phase: "end",
      scope: "overlay",
      name: "overlay.tool",
      elapsedInMilliseconds: 40,
      status: "ok",
      context: { traceId: "trace-2", sessionId: "session-2", callId: "call-2" },
      fields: { targetCount: 2, drawnCount: 1 },
    });
    expect(recording.records[2]).toMatchObject({
      kind: "span",
      phase: "start",
      name: "overlay.capture",
      status: "running",
    });
    expect(recording.records[3]).toMatchObject({
      kind: "span",
      phase: "end",
      name: "overlay.capture",
      elapsedInMilliseconds: 60,
      status: "error",
      fields: { error: { name: "Error", message: "camera unavailable" } },
    });
    expect(recording.records[4]).toMatchObject({
      kind: "span",
      phase: "start",
      name: "overlay.points",
      status: "running",
    });
    expect(recording.records[5]).toMatchObject({
      kind: "span",
      phase: "end",
      name: "overlay.points",
      elapsedInMilliseconds: 30,
      status: "cancelled",
      fields: { reason: "closed" },
    });
    expect(recording.records[0]?.kind === "span" && recording.records[0].spanId).toBe(
      recording.records[1]?.kind === "span" && recording.records[1].spanId,
    );
    expect(recording.records[0]?.kind === "span" && recording.records[0].spanId).not.toBe(
      recording.records[2]?.kind === "span" && recording.records[2].spanId,
    );
  });

  test("emits span starts immediately so an open span appears in snapshots", () => {
    const buffer = createRecordBuffer(10);
    const logger = createObservability({ sinks: [buffer], clock: () => 500 }).logger("gemini");
    const span = logger.span("gemini.connect", { model: "gemini-live-1" });

    const openRecords = buffer.getRecords();

    expect(openRecords).toHaveLength(1);
    expect(openRecords[0]).toMatchObject({
      kind: "span",
      phase: "start",
      status: "running",
      elapsedInMilliseconds: 0,
      scope: "gemini",
      name: "gemini.connect",
      spanId: "span-1",
      parentSpanId: null,
      timestamp: "1970-01-01T00:00:00.500Z",
      startedAt: "1970-01-01T00:00:00.500Z",
      fields: { model: "gemini-live-1" },
    });
    span.end({ connected: true });
    expect(buffer.getRecords()).toHaveLength(2);
    expect(buffer.getRecords()[1]).toMatchObject({
      phase: "end",
      status: "ok",
      spanId: "span-1",
      startedAt: "1970-01-01T00:00:00.500Z",
    });
  });

  test("links child spans to their parent span id", () => {
    const recording = createRecordingSink();
    const logger = createObservability({ sinks: [recording.sink], clock: () => 100 }).logger(
      "overlay",
    );
    const parent = logger.span("overlay.tool");
    const child = parent.span("overlay.capture", { widthInPixels: 640 });
    const explicitChild = logger.span("overlay.points", {}, parent.spanId);

    child.end();
    explicitChild.end();
    parent.end();

    const spanRecords = recording.records.filter((record) => record.kind === "span");
    const parentStart = spanRecords.find(
      (record) => record.phase === "start" && record.name === "overlay.tool",
    );
    const childStart = spanRecords.find(
      (record) => record.phase === "start" && record.name === "overlay.capture",
    );
    const explicitStart = spanRecords.find(
      (record) => record.phase === "start" && record.name === "overlay.points",
    );

    expect(parentStart?.kind === "span" && parentStart.spanId).toBe("span-1");
    expect(childStart).toMatchObject({ spanId: "span-2", parentSpanId: "span-1" });
    expect(explicitStart).toMatchObject({ spanId: "span-3", parentSpanId: "span-1" });
    expect(parentStart).toMatchObject({ phase: "start", parentSpanId: null });
  });
});
