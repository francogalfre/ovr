import { describe, expect, test } from "bun:test";

import { createRecordBuffer } from "@ovr/observability/buffer";
import { createObservability } from "@ovr/observability/logger";
import { EMPTY_LOG_CONTEXT } from "@ovr/observability/schema";
import type { ObservabilityRecord, SpanRecord } from "@ovr/observability/schema";
import { createOverlayPointLookup } from "@ovr/drawing/overlay/lookup";
import { answerOverlayToolCall } from "@ovr/drawing/overlay/tool";
import type { OverlayToolDependencies } from "@ovr/drawing/overlay/schema";
import { createDrawingStore } from "@ovr/drawing/overlay/store";
import type { LiveToolCall } from "@ovr/contracts/live/contract";
import { API_KEY, createFakeGateway } from "@ovr/drawing/tests/point/fakes";

const TOOL_CALL: LiveToolCall = {
  callId: "call-1",
  name: "overlay",
  arguments: {
    items: [
      { kind: "ring", target: "the screw" },
      { kind: "label", target: "the screw", text: "Secret label text" },
    ],
  },
};

function findSpan(
  records: readonly ObservabilityRecord[],
  name: string,
  phase: "start" | "end",
): SpanRecord | undefined {
  const match = records.find(
    (record) => record.kind === "span" && record.name === name && record.phase === phase,
  );

  return match?.kind === "span" ? match : undefined;
}

function createDependencies(
  findPoints: OverlayToolDependencies["findPoints"],
  logger: OverlayToolDependencies["logger"],
) {
  const dependencies: OverlayToolDependencies = {
    provider: "gemini",
    apiKey: API_KEY,
    drawingStore: createDrawingStore(() => 0),
    capture: async () => new Blob([new Uint8Array([1, 2, 3])], { type: "image/jpeg" }),
    findPoints,
  };

  if (logger === undefined) {
    return dependencies;
  }

  return { ...dependencies, logger };
}

describe("overlay diagnostics wiring", () => {
  test("records spans and point metadata with correlation, without media or keys", async () => {
    const buffer = createRecordBuffer(50);
    const observability = createObservability({
      sinks: [buffer],
      isEnabled: true,
      isTextEnabled: true,
      context: { ...EMPTY_LOG_CONTEXT, traceId: "trace-1" },
    });
    const logger = observability
      .logger("overlay")
      .child({ sessionId: "session-1", callId: "call-1" });
    const gateway = createFakeGateway({
      answerText: JSON.stringify({
        found: [{ label: "the screw", point: [250, 500], confidence: 0.9 }],
      }),
      status: 200,
    });
    const dependencies = createDependencies(
      createOverlayPointLookup(gateway.fetch, logger),
      logger,
    );

    const output = await answerOverlayToolCall(TOOL_CALL, dependencies);
    const records = buffer.getRecords();
    const serialized = JSON.stringify(records);

    expect(output).toEqual({
      drawn: ["call-1-ring-1", "call-1-label-2"],
      missing: [],
    });
    expect(records.map((record) => (record.kind === "span" ? record.name : record.event))).toEqual(
      expect.arrayContaining([
        "overlay.arguments",
        "overlay.targets",
        "overlay.capture",
        "overlay.points",
        "point.request",
        "answer.fetch",
        "overlay.store",
        "overlay.drawings",
        "overlay.result",
        "overlay.tool",
      ]),
    );
    expect(records.every((record) => record.context.traceId === "trace-1")).toBe(true);
    expect(records.every((record) => record.context.sessionId === "session-1")).toBe(true);
    expect(records.every((record) => record.context.callId === "call-1")).toBe(true);
    expect(serialized).not.toContain(API_KEY);
    expect(serialized).not.toContain("AQID");
    expect(serialized).not.toContain("inlineData");
    expect(serialized).not.toContain("candidates");

    const pointFetch = findSpan(records, "answer.fetch", "end");
    expect(pointFetch?.fields).toMatchObject({
      model: "gemini-3.5-flash-lite",
      mimeType: "image/jpeg",
      frameSizeInBytes: 3,
      status: 200,
    });
    const pointRequest = findSpan(records, "point.request", "end");
    expect(pointRequest?.fields).toMatchObject({
      found: [{ label: "the screw", point: [250, 500], confidence: 0.9 }],
    });
    const overlayStore = findSpan(records, "overlay.store", "end");
    expect(overlayStore?.fields).toMatchObject({
      count: 2,
      addedIds: ["call-1-ring-1", "call-1-label-2"],
      kinds: ["ring", "label"],
    });
    const overlayToolStart = findSpan(records, "overlay.tool", "start");
    const overlayCaptureStart = findSpan(records, "overlay.capture", "start");
    const overlayPointsStart = findSpan(records, "overlay.points", "start");
    const pointRequestStart = findSpan(records, "point.request", "start");
    const pointFetchStart = findSpan(records, "answer.fetch", "start");
    expect(overlayCaptureStart?.parentSpanId).toBe(overlayToolStart?.spanId);
    expect(overlayPointsStart?.parentSpanId).toBe(overlayToolStart?.spanId);
    expect(overlayStore?.parentSpanId).toBe(overlayToolStart?.spanId);
    expect(pointRequestStart?.parentSpanId).toBe(overlayPointsStart?.spanId);
    expect(pointFetchStart?.parentSpanId).toBe(pointRequestStart?.spanId);
    expect(pointRequest?.spanId).toBe(pointRequestStart?.spanId);
    expect(pointFetch?.spanId).toBe(pointFetchStart?.spanId);
  });

  test("does not retain tool arguments or results when local text is disabled", async () => {
    const buffer = createRecordBuffer(50);
    const logger = createObservability({
      sinks: [buffer],
      isEnabled: true,
      isTextEnabled: false,
      context: { ...EMPTY_LOG_CONTEXT, traceId: "trace-2" },
    })
      .logger("overlay")
      .child({ sessionId: "session-2", callId: "call-2" });
    const dependencies = createDependencies(
      async () => ({
        found: [{ label: "the screw", point: [250, 500], confidence: 0.9 }],
      }),
      logger,
    );

    const output = await answerOverlayToolCall(
      {
        ...TOOL_CALL,
        callId: "call-2",
        arguments: {
          items: [{ kind: "ring", target: "the screw" }],
        },
      },
      dependencies,
    );
    const records = buffer.getRecords();
    const serialized = JSON.stringify(records);

    expect(output).toEqual({ drawn: ["call-2-ring-1"], missing: [] });
    expect(records.length).toBeGreaterThan(0);
    expect(
      records.some((record) => record.kind === "log" && record.event === "overlay.arguments"),
    ).toBe(false);
    expect(
      records.some((record) => record.kind === "log" && record.event === "overlay.result"),
    ).toBe(false);
    expect(serialized).not.toContain("the screw");
    expect(serialized).not.toContain("Secret label text");
  });

  test("logs pointing failures without the API key, frame or raw response", async () => {
    const buffer = createRecordBuffer(50);
    const observability = createObservability({
      sinks: [buffer],
      isEnabled: true,
      isTextEnabled: true,
      context: { ...EMPTY_LOG_CONTEXT, traceId: "trace-3" },
    });
    const logger = observability
      .logger("overlay")
      .child({ sessionId: "session-3", callId: "call-3" });
    const gateway = createFakeGateway({ answerText: API_KEY, status: 401 });
    const dependencies = createDependencies(
      createOverlayPointLookup(gateway.fetch, logger),
      logger,
    );

    const output = await answerOverlayToolCall(
      {
        ...TOOL_CALL,
        callId: "call-3",
        arguments: { items: [{ kind: "ring", target: "the screw" }] },
      },
      dependencies,
    );
    const records = buffer.getRecords();
    const serialized = JSON.stringify(records);

    expect(output).toEqual({
      error: expect.stringContaining("Gemini rejected the API key (invalid_api_key, status 401)"),
    });
    expect(serialized).not.toContain(API_KEY);
    expect(serialized).not.toContain("AQID");
    expect(findSpan(records, "answer.fetch", "end")).toMatchObject({
      status: "error",
      fields: {
        status: 401,
        error: { message: "Gemini rejected the API key (invalid_api_key, status 401)" },
      },
    });
    expect(findSpan(records, "overlay.tool", "end")).toMatchObject({ status: "error" });
  });

  test("keeps the overlay answer working with the disabled no-op logger", async () => {
    const buffer = createRecordBuffer(50);
    const logger = createObservability({ sinks: [buffer], isEnabled: false }).logger("overlay");
    const dependencies = createDependencies(
      async () => ({
        found: [{ label: "the screw", point: [250, 500], confidence: 0.9 }],
      }),
      logger,
    );

    const output = await answerOverlayToolCall(TOOL_CALL, dependencies);

    expect(output).toEqual({
      drawn: ["call-1-ring-1", "call-1-label-2"],
      missing: [],
    });
    expect(buffer.getRecords()).toEqual([]);
  });
});
