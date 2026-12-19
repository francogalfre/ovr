import { describe, expect, test } from "bun:test";

import { createRecordBuffer } from "@ovr/observability/buffer";
import { createObservability } from "@ovr/observability/logger";
import { EMPTY_LOG_CONTEXT } from "@ovr/observability/schema";

function createRecord(event: string) {
  return {
    kind: "log" as const,
    timestamp: "2026-12-19T00:00:00.000Z",
    elapsedInMilliseconds: 0,
    level: "info" as const,
    scope: "test",
    event,
    context: EMPTY_LOG_CONTEXT,
    fields: {},
  };
}

describe("createRecordBuffer", () => {
  test("keeps only the newest records within its limit", () => {
    const buffer = createRecordBuffer(3);

    for (const event of ["one", "two", "three", "four", "five"]) {
      buffer.write(createRecord(event));
    }

    expect(buffer.getCount()).toBe(3);
    expect(
      buffer.getRecords().map((record) => (record.kind === "log" ? record.event : "")),
    ).toEqual(["three", "four", "five"]);
  });

  test("returns a snapshot copy and notifies subscribers", () => {
    const buffer = createRecordBuffer(5);
    const events: string[] = [];
    const unsubscribe = buffer.subscribe(() => {
      events.push("changed");
    });

    buffer.write(createRecord("one"));
    const snapshot = [...buffer.getRecords()];
    snapshot.pop();
    unsubscribe();
    buffer.write(createRecord("two"));

    expect(buffer.getCount()).toBe(2);
    expect(events).toEqual(["changed"]);
  });

  test("contains throwing listeners and clears records safely", () => {
    const buffer = createRecordBuffer(2);

    buffer.subscribe(() => {
      throw new Error("listener failed");
    });
    expect(() => buffer.write(createRecord("one"))).not.toThrow();
    expect(() => buffer.clear()).not.toThrow();
    expect(buffer.getCount()).toBe(0);
    expect(buffer.getRecords()).toEqual([]);
  });

  test("is bounded through an observability logger", () => {
    const buffer = createRecordBuffer(2);
    const logger = createObservability({ sinks: [buffer] }).logger("test");

    logger.info("one");
    logger.info("two");
    logger.info("three");

    expect(buffer.getRecords()).toHaveLength(2);
    expect(buffer.getRecords()[0]).toMatchObject({ event: "two" });
    expect(buffer.getRecords()[1]).toMatchObject({ event: "three" });
  });
});
