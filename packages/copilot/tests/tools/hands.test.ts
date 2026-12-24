import { describe, expect, test } from "bun:test";

import { pointFound } from "@ovr/drawing/tests/overlay/harness";
import { dropCameraDrawings } from "@ovr/copilot/session/drop";
import { answerToolCall } from "@ovr/copilot/tools/dispatch";
import { createToolCall, createToolHarness } from "@ovr/copilot/tests/tools/fakes";

const TURN = { hands: [{ target: "valve", movement: "turn" }] };

function createHandsHarness() {
  const harness = createToolHarness({
    findPoints: async () => ({
      found: [pointFound("valve", 500, 500, [450, 400, 550, 600])],
    }),
    solidClock: { now: () => 0, wait: () => Promise.withResolvers<void>().promise },
  });
  const listIds = () => harness.drawingStore.getDrawings().map(({ drawing }) => drawing.id);

  return { ...harness, listIds };
}

describe("hands through the dispatcher", () => {
  test("answers with what the hands show", async () => {
    const harness = createHandsHarness();

    const output = await answerToolCall(createToolCall("hands", TURN), harness.dependencies);

    expect(output).toMatchObject({ shown: [{ hand: "right", target: "valve" }] });
    expect(harness.listIds()).toEqual(["call-1-hands-1"]);
  });

  test("are removed by clear", async () => {
    const harness = createHandsHarness();
    await answerToolCall(createToolCall("hands", TURN), harness.dependencies);

    await answerToolCall(createToolCall("clear", {}), harness.dependencies);

    expect(harness.listIds()).toEqual([]);
  });

  test("are removed by a camera switch", async () => {
    const harness = createHandsHarness();
    await answerToolCall(createToolCall("hands", TURN), harness.dependencies);

    dropCameraDrawings(harness.drawingStore);

    expect(harness.listIds()).toEqual([]);
  });

  test("show how to do a task step and leave with it", async () => {
    const harness = createHandsHarness();
    const steps = [
      { say: "Close the valve", draw: [{ name: "valve", movement: "turn" }] },
      { say: "Wait a minute" },
    ];

    await answerToolCall(
      createToolCall("start_task", { title: "Bleed", steps }),
      harness.dependencies,
    );
    const shown = harness.listIds();
    await answerToolCall(createToolCall("next_step", { from: 1 }), harness.dependencies);

    expect(shown).toEqual(["step-call-1-hands-hands-1"]);
    expect(harness.listIds()).toEqual([]);
  });
});
