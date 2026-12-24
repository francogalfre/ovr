import { describe, expect, test } from "bun:test";

import type { Guide } from "@ovr/contracts/guide/schema";
import type { ReferenceFrame } from "@ovr/contracts/overlay/drawing";
import type { PhotoInput, PhotoReading } from "@ovr/live/photo/schema";
import { answerToolCall } from "@ovr/copilot/tools/dispatch";
import type { PhotoLookup, ToolDependencies } from "@ovr/copilot/tools/schema";
import { createToolCall, createToolHarness } from "@ovr/copilot/tests/tools/fakes";

const GUIDE: Guide = {
  id: "photo",
  version: 1,
  title: "Panqueques",
  language: "es-AR",
  category: "recipe",
  ingredients: [
    { id: "item-1", label: "200 g de harina", count: 1, emoji: "🌾" },
    { id: "item-2", label: "? g de azúcar", count: 1, confidence: "low" },
  ],
  steps: [
    {
      id: "step-1",
      say: "Mezclá todo",
      success: "Masa lisa",
      parts: ["item-1"],
      errors: [],
    },
    {
      id: "step-2",
      say: "Horneá lo indicado",
      success: "Dorado",
      parts: [],
      errors: [],
      confidence: "low",
    },
  ],
};

const READING: PhotoReading = { outcome: "guide", kind: "recipe", isGrouped: false, guide: GUIDE };

const READ = createToolCall("read_photo", { goal: "  cocinar \n esto " });

function createFrame(first: number, second: number): ReferenceFrame {
  const pixels = Uint8Array.from({ length: 64 }, (_, index) => (index % 2 ? second : first));

  return { width: 8, height: 8, pixels };
}

function createPhotoHarness(reading: PhotoReading, overrides: Partial<ToolDependencies> = {}) {
  const inputs: PhotoInput[] = [];
  const harness = createToolHarness({
    readPhoto: async (input) => {
      inputs.push(input);

      return reading;
    },
    captureReference: () => createFrame(40, 200),
    ...overrides,
  });

  return { ...harness, inputs };
}

describe("read_photo tool", () => {
  test("starts the task at step one and lists what could not be read", async () => {
    const harness = createPhotoHarness(READING);

    const output = await answerToolCall(READ, harness.dependencies);

    expect(output).toMatchObject({
      read: "recipe",
      step: 1,
      of: 2,
      say: "Mezclá todo",
      items: ["200 g de harina", "? g de azúcar"],
      unclear: { items: ["? g de azúcar"], steps: [{ step: 2, say: "Horneá lo indicado" }] },
    });
    expect(harness.inputs[0]).toMatchObject({ goal: "cocinar esto", language: "es-AR" });
    expect(harness.dependencies.taskStore.getMachine()?.task.title).toBe("Panqueques");
    expect(harness.drawingStore.getDrawings()[0]?.drawing.id).toStartWith("step-");
  });

  test("never checks an unclear step against a guessed condition", async () => {
    const harness = createPhotoHarness(READING);
    await answerToolCall(READ, harness.dependencies);

    const moved = await answerToolCall(
      createToolCall("next_step", { from: 1 }),
      harness.dependencies,
    );
    const checked = await answerToolCall(
      createToolCall("check_step", { from: 2 }),
      harness.dependencies,
    );

    expect(moved).toMatchObject({ unclearStep: expect.any(String) });
    expect(moved).not.toHaveProperty("doneWhen");
    expect(checked).toMatchObject({ check: "none" });
  });

  test("asks before it replaces a running task", async () => {
    const harness = createPhotoHarness(READING);
    await answerToolCall(READ, harness.dependencies);

    const refused = await answerToolCall(READ, harness.dependencies);
    const replaced = await answerToolCall(
      createToolCall("read_photo", { replace: true }),
      harness.dependencies,
    );

    expect(refused).toMatchObject({ read: "nothing", advice: expect.stringContaining("replace") });
    expect(replaced).toMatchObject({ read: "recipe" });
    expect(harness.inputs).toHaveLength(2);
  });

  test("treats a step that uses an unclear ingredient as unclear", async () => {
    const steps = GUIDE.steps.map((step) => ({ ...step, parts: ["item-2"] }));
    const harness = createPhotoHarness({ ...READING, guide: { ...GUIDE, steps } });

    const output = await answerToolCall(READ, harness.dependencies);

    expect(output).toMatchObject({ step: 1, unclearStep: expect.any(String) });
    expect(output).not.toHaveProperty("doneWhen");
  });

  test("starts nothing and passes on why when the picture is refused", async () => {
    const harness = createPhotoHarness({
      outcome: "refused",
      reason: "too little can be read",
      advice: "Ask the user for more light.",
    });

    const output = await answerToolCall(READ, harness.dependencies);

    expect(output).toEqual({
      read: "nothing",
      reason: "too little can be read",
      advice: "Ask the user for more light.",
    });
    expect(harness.dependencies.taskStore.getMachine()).toBeNull();
  });

  test.each([
    ["the camera is off or not ready", { isCameraLive: () => false }],
    ["the picture is too dark", { captureReference: () => createFrame(2, 9) }],
  ])("does not ask the model when %s", async (reason, overrides) => {
    const harness = createPhotoHarness(READING, overrides);

    const output = await answerToolCall(READ, harness.dependencies);

    expect(output).toMatchObject({ read: "nothing", reason });
    expect(harness.inputs).toEqual([]);
  });

  test.each(["task", "session", "camera", "switch", "read"])(
    "discards the answer when the %s changes while reading",
    async (change) => {
      const pending = Promise.withResolvers<PhotoReading>();
      const started = Promise.withResolvers<void>();
      let isCurrent = true;
      let isSameCamera = true;
      let cameraSource = new Blob();
      let readPhoto: PhotoLookup = () => {
        started.resolve();

        return pending.promise;
      };
      const harness = createPhotoHarness(READING, {
        readPhoto: (input) => readPhoto(input),
        isCurrentSession: () => isCurrent,
        isSameCamera: () => isSameCamera,
        readCameraSource: () => cameraSource,
      });
      const answer = answerToolCall(READ, harness.dependencies);
      await started.promise;

      if (change === "task") {
        harness.dependencies.taskStore.setMachine(null);
      }

      if (change === "read") {
        readPhoto = async () => ({ outcome: "refused", reason: "other", advice: "" });
        await answerToolCall(READ, harness.dependencies);
      }

      isCurrent = change !== "session";
      isSameCamera = change !== "switch";
      cameraSource = change === "camera" ? new Blob() : cameraSource;
      pending.resolve(READING);

      expect(await answer).toMatchObject({ read: "discarded" });
      expect(harness.dependencies.taskStore.getMachine()).toBeNull();
    },
  );
});
