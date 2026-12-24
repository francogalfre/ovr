import { describe, expect, test } from "bun:test";

import type { Task } from "@ovr/contracts/guide/task";
import type { ReferenceFrame } from "@ovr/contracts/overlay/drawing";
import type { StepCheck } from "@ovr/live/check/schema";
import { start } from "@ovr/shared/guide/machine";
import { answerToolCall } from "@ovr/copilot/tools/dispatch";
import type { StepCheckLookup, ToolDependencies } from "@ovr/copilot/tools/schema";
import { createToolCall, createToolHarness } from "@ovr/copilot/tests/tools/fakes";

const TASK: Task = {
  title: "Shelf",
  items: [],
  steps: [
    {
      say: "Tighten the screw",
      success: "The screw is flush",
      draw: [],
      errors: [{ id: "loose", looksLike: "screw sticking out", say: "Turn it further" }],
    },
    { say: "Hang the shelf", draw: [], errors: [] },
  ],
};

const FAILURE: StepCheck = {
  decision: "fail",
  explanation: "The screw sticks out.",
  label: "loose screw",
  errorId: "loose",
  region: { kind: "box", box: [400, 300, 600, 700] },
};

const CHECK = createToolCall("check_step", { from: 1 });

function createFrame(first: number, second: number): ReferenceFrame {
  const pixels = Uint8Array.from({ length: 64 }, (_, index) => (index % 2 ? second : first));

  return { width: 8, height: 8, pixels };
}

function createCheckHarness(check: StepCheck, overrides: Partial<ToolDependencies> = {}) {
  const harness = createToolHarness({
    checkStep: async () => check,
    captureReference: () => createFrame(40, 200),
    ...overrides,
  });

  harness.dependencies.taskStore.setMachine(start(TASK));

  return harness;
}

function readStepIndex({ dependencies }: ReturnType<typeof createToolHarness>): number | undefined {
  return dependencies.taskStore.getMachine()?.stepIndex;
}

function readIds({ drawingStore }: ReturnType<typeof createToolHarness>): string[] {
  return drawingStore.getDrawings().map((entry) => entry.drawing.id);
}

function createPendingCheck() {
  const pending = Promise.withResolvers<StepCheck>();
  const started = Promise.withResolvers<void>();
  const checkStep: StepCheckLookup = () => {
    started.resolve();

    return pending.promise;
  };

  return { pending, started, checkStep };
}

describe("check_step tool", () => {
  test("moves to the next step on a pass", async () => {
    const harness = createCheckHarness({ decision: "pass", explanation: "Flush." });

    const output = await answerToolCall(CHECK, harness.dependencies);

    expect(output).toEqual({
      check: "pass",
      explanation: "Flush.",
      step: 2,
      of: 2,
      say: "Hang the shelf",
    });
    expect(readStepIndex(harness)).toBe(1);
  });

  test("keeps the step on a fail and draws the problem in the error style", async () => {
    const harness = createCheckHarness(FAILURE);

    const output = await answerToolCall(CHECK, harness.dependencies);

    expect(output).toMatchObject({
      check: "fail",
      step: 1,
      marked: true,
      errorId: "loose",
      fix: "Turn it further",
    });
    expect(harness.dependencies.taskStore.getMachine()?.errorId).toBe("loose");
    expect(harness.drawingStore.getDrawings()[0]?.drawing).toMatchObject({
      kind: "box",
      style: "error",
      text: "loose screw",
      box: { x: 300, y: 400, width: 400, height: 200 },
    });
  });

  test("marks a point with a ring and a label when the error is unknown", async () => {
    const harness = createCheckHarness({
      ...FAILURE,
      errorId: null,
      region: { kind: "point", point: [500, 500] },
    });

    const output = await answerToolCall(CHECK, harness.dependencies);

    expect(output).not.toHaveProperty("errorId");
    expect(harness.dependencies.taskStore.getMachine()?.errorId).toBeNull();
    expect(readIds(harness)).toEqual(["step-check-call-1", "step-check-call-1-label"]);
  });

  test("keeps the step when the answer is uncertain", async () => {
    const harness = createCheckHarness({
      decision: "uncertain",
      explanation: "",
      reason: "not sure enough from this view",
    });

    const output = await answerToolCall(CHECK, harness.dependencies);

    expect(output).toMatchObject({ check: "uncertain", reason: "not sure enough from this view" });
    expect(readStepIndex(harness)).toBe(0);
    expect(readIds(harness)).toEqual([]);
  });

  test.each([
    [null, "the camera is off or not ready"],
    [createFrame(2, 9), "the picture is too dark"],
    [createFrame(128, 128), "the picture is blank"],
  ])("does not ask the model about the frame %#", async (frame, reason) => {
    let requestCount = 0;
    const harness = createCheckHarness(FAILURE, {
      captureReference: () => frame,
      checkStep: async () => {
        requestCount += 1;

        return FAILURE;
      },
    });

    const output = await answerToolCall(CHECK, harness.dependencies);

    expect(output).toMatchObject({ check: "uncertain", reason });
    expect(requestCount).toBe(0);
  });

  test("refuses a wrong step number and leaves a step without success to the user", async () => {
    const harness = createCheckHarness(FAILURE);

    const refused = await answerToolCall(
      createToolCall("check_step", { from: 2 }),
      harness.dependencies,
    );
    await answerToolCall(createToolCall("next_step", { from: 1 }), harness.dependencies);
    const unchecked = await answerToolCall(
      createToolCall("check_step", { from: 2 }),
      harness.dependencies,
    );

    expect(refused).toMatchObject({ error: expect.stringContaining("from 1"), step: 1 });
    expect(unchecked).toMatchObject({ check: "none", step: 2 });
    expect(harness.pointRequests).toEqual([]);
  });

  test.each(["next_step", "check_step"])("removes the error mark on %s", async (name) => {
    let check: StepCheck = FAILURE;
    const harness = createCheckHarness(FAILURE, { checkStep: async () => check });
    await answerToolCall(CHECK, harness.dependencies);
    check = { decision: "uncertain", explanation: "", reason: "unclear" };

    await answerToolCall(createToolCall(name, { from: 1 }), harness.dependencies);

    expect(readIds(harness)).toEqual([]);
  });

  test("moves with next_step when the user insists after a fail", async () => {
    const harness = createCheckHarness(FAILURE);
    await answerToolCall(CHECK, harness.dependencies);

    await answerToolCall(createToolCall("next_step", { from: 1 }), harness.dependencies);

    expect(readStepIndex(harness)).toBe(1);
  });

  test("does not ask the model when the camera shows a frozen picture", async () => {
    let requestCount = 0;
    const harness = createCheckHarness(FAILURE, {
      isCameraLive: () => false,
      checkStep: async () => {
        requestCount += 1;

        return FAILURE;
      },
    });

    const output = await answerToolCall(CHECK, harness.dependencies);

    expect(output).toMatchObject({ reason: "the camera is off or not ready" });
    expect(requestCount).toBe(0);
  });

  test("does not blame the camera when the picture cannot be prepared", async () => {
    const harness = createCheckHarness(FAILURE, {
      capture: async () => {
        throw new Error("The camera frame is larger than 300 KB.");
      },
    });

    const output = await answerToolCall(CHECK, harness.dependencies);

    expect(output).toMatchObject({ check: "uncertain", reason: "the picture could not be taken" });
  });

  test("says nothing is marked when the problem is outside the visible part", async () => {
    const harness = createCheckHarness(
      { ...FAILURE, region: { kind: "point", point: [500, 100] } },
      {
        readViewport: () => ({
          videoSize: { width: 1280, height: 720 },
          displaySize: { width: 390, height: 844 },
        }),
      },
    );

    const output = await answerToolCall(CHECK, harness.dependencies);

    expect(output).toMatchObject({ check: "fail", marked: false });
    expect(output).toMatchObject({ advice: expect.stringContaining("nothing is marked") });
    expect(readIds(harness)).toEqual([]);
  });

  test.each(["step", "session", "camera", "switch"])(
    "changes nothing when the %s changes before the answer",
    async (change) => {
      const { pending, started, checkStep } = createPendingCheck();
      let isCurrent = true;
      let isSameCamera = true;
      let cameraSource = new Blob();
      const harness = createCheckHarness(FAILURE, {
        checkStep,
        isCurrentSession: () => isCurrent,
        isSameCamera: () => isSameCamera,
        readCameraSource: () => cameraSource,
      });
      const answer = answerToolCall(CHECK, harness.dependencies);
      await started.promise;

      if (change === "step") {
        await answerToolCall(createToolCall("next_step", { go: "repeat" }), harness.dependencies);
      }

      isCurrent = change !== "session";
      isSameCamera = change !== "switch";
      cameraSource = change === "camera" ? new Blob() : cameraSource;
      pending.resolve({ decision: "pass", explanation: "" });

      expect(await answer).toMatchObject({ check: "discarded" });
      expect(readStepIndex(harness)).toBe(0);
      expect(readIds(harness)).toEqual([]);
    },
  );

  test("only the latest check counts", async () => {
    const first = createPendingCheck();
    let check: StepCheckLookup = first.checkStep;
    const harness = createCheckHarness(FAILURE, { checkStep: (input) => check(input) });
    const firstAnswer = answerToolCall(CHECK, harness.dependencies);
    await first.started.promise;
    check = async () => ({ decision: "uncertain", explanation: "", reason: "unclear" });
    await answerToolCall(CHECK, harness.dependencies);

    first.pending.resolve({ decision: "pass", explanation: "" });

    expect(await firstAnswer).toMatchObject({ check: "discarded" });
    expect(readStepIndex(harness)).toBe(0);
  });
});
