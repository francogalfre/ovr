import { describe, expect, test } from "bun:test";

import {
  MAXIMUM_PHOTO_ITEM_COUNT,
  MAXIMUM_PHOTO_NAME_LENGTH,
  MAXIMUM_STEP_THING_COUNT,
  MAXIMUM_TASK_SAY_LENGTH,
  MAXIMUM_TASK_STEP_COUNT,
  MAXIMUM_TASK_SUCCESS_LENGTH,
  MAXIMUM_TASK_TITLE_LENGTH,
} from "@ovr/contracts/guide/limits";
import { parsePhotoAnswer } from "@ovr/live/photo/answer";
import { buildGuideTask } from "@ovr/shared/guide/convert";
import { start } from "@ovr/shared/guide/machine";
import { createFakeFactory, createMemoryHarness } from "@ovr/copilot/tests/memory/fakes";

function buildLargestPhotoTask() {
  const items = Array.from({ length: MAXIMUM_PHOTO_ITEM_COUNT }, (_, index) => ({
    name: `${index} `.padEnd(MAXIMUM_PHOTO_NAME_LENGTH, "a"),
    count: 1,
    emoji: "🔩",
    confidence: "high",
  }));
  const steps = Array.from({ length: MAXIMUM_TASK_STEP_COUNT }, (_, index) => ({
    say: `${index} `.padEnd(MAXIMUM_TASK_SAY_LENGTH, "b"),
    success: "c".repeat(MAXIMUM_TASK_SUCCESS_LENGTH),
    items: Array.from({ length: MAXIMUM_STEP_THING_COUNT }, (_unused, thing) => thing + 1),
    confidence: index === 1 ? "low" : "high",
  }));
  const answer = {
    kind: "manual",
    problem: "none",
    title: "d".repeat(MAXIMUM_TASK_TITLE_LENGTH),
    grouped: false,
    items,
    steps,
  };
  const reading = parsePhotoAnswer(JSON.stringify(answer), "es");

  if (reading.outcome !== "guide") {
    throw new Error(reading.reason);
  }

  return buildGuideTask(reading.guide);
}

describe("memory of a photo task", () => {
  test("saves and restores the largest task read_photo can produce", async () => {
    const task = buildLargestPhotoTask();
    const factory = createFakeFactory();
    const first = createMemoryHarness(factory);
    await first.memoryStore.setPersistent(true);
    first.taskStore.setMachine(start(task).pass());
    await Bun.sleep(20);

    const second = createMemoryHarness(factory);
    await second.memoryStore.restore();

    expect(first.memoryStore.getSnapshot().hasStorageFailed).toBe(false);
    expect(second.taskStore.getMachine()?.stepIndex).toBe(1);
    expect(second.taskStore.getMachine()?.task).toEqual(JSON.parse(JSON.stringify(task)));
  });

  test("marks a failed save when a task does not fit the stored shape", async () => {
    const task = buildLargestPhotoTask();
    const harness = createMemoryHarness();
    await harness.memoryStore.setPersistent(true);

    harness.taskStore.setMachine(start({ ...task, items: [...task.items, "extra"] }));
    await Bun.sleep(20);

    expect(harness.memoryStore.getSnapshot().hasStorageFailed).toBe(true);
  });
});
