import { describe, expect, test } from "bun:test";

import { createObservability } from "@ovr/observability/logger";
import { exportRecordsAsJson, exportRecordsAsJsonLines } from "@ovr/observability/export";
import { createRecordBuffer } from "@ovr/observability/buffer";
import { OBSERVABILITY_FORMAT_VERSION } from "@ovr/observability/schema";

describe("diagnostic exports", () => {
  test("exports a versioned JSON document with all records", () => {
    let now = 1_000;
    const buffer = createRecordBuffer(10);
    const logger = createObservability({ sinks: [buffer], clock: () => now }).logger("gemini");

    logger.info("gemini.connected", { model: "gemini-live-1" });
    const span = logger.span("gemini.connect");
    now = 1_050;
    span.end();

    const exported = JSON.parse(
      exportRecordsAsJson(buffer.getRecords(), "2026-12-19T00:00:00.000Z"),
    );

    expect(exported).toMatchObject({
      version: OBSERVABILITY_FORMAT_VERSION,
      exportedAt: "2026-12-19T00:00:00.000Z",
      records: [
        { kind: "log", event: "gemini.connected" },
        { kind: "span", phase: "start", name: "gemini.connect", status: "running" },
        {
          kind: "span",
          phase: "end",
          name: "gemini.connect",
          elapsedInMilliseconds: 50,
          status: "ok",
        },
      ],
    });
    expect(exported.records[1].spanId).toBe(exported.records[2].spanId);
  });

  test("exports an open span before it ends", () => {
    const buffer = createRecordBuffer(10);
    const logger = createObservability({ sinks: [buffer], clock: () => 1_000 }).logger("overlay");
    logger.span("overlay.tool", { callId: "call-1" });

    const lines = exportRecordsAsJsonLines(buffer.getRecords()).trim().split("\\n");

    expect(lines).toHaveLength(1);
    expect(JSON.parse(lines[0] ?? "")).toMatchObject({
      kind: "span",
      phase: "start",
      status: "running",
      name: "overlay.tool",
      spanId: "span-1",
      parentSpanId: null,
      startedAt: "1970-01-01T00:00:01.000Z",
      fields: { callId: "call-1" },
    });
  });

  test("exports one JSON object per line and no content for an empty buffer", () => {
    const buffer = createRecordBuffer(10);
    const logger = createObservability({ sinks: [buffer] }).logger("overlay");

    logger.info("overlay.tool");
    logger.warn("overlay.failed");

    const lines = exportRecordsAsJsonLines(buffer.getRecords()).trim().split("\n");

    expect(lines).toHaveLength(2);
    expect(JSON.parse(lines[0] ?? "")).toMatchObject({ event: "overlay.tool" });
    expect(JSON.parse(lines[1] ?? "")).toMatchObject({ event: "overlay.failed", level: "warn" });
    expect(exportRecordsAsJsonLines([])).toBe("");
  });
});
