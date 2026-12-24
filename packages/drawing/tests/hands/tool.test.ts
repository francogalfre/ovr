import { describe, expect, test } from "bun:test";

import type { JsonObject } from "@ovr/contracts/live/contract";

import { createHandsStore } from "@ovr/drawing/hands/store";
import { listPlacements } from "@ovr/drawing/hands/sync";
import { answerHandsToolCall } from "@ovr/drawing/hands/tool";
import { answerOverlayToolCall } from "@ovr/drawing/overlay/tool";
import { createSolidStore } from "@ovr/drawing/solid/store";
import { createHarness, pointFound } from "@ovr/drawing/tests/overlay/harness";

const KNOB = pointFound("knob", 500, 500, [450, 400, 550, 600]);

const TURN = { hands: [{ target: "knob", movement: "turn", direction: "clockwise" }] };

function createHandsHarness(found = [KNOB]) {
  const harness = createHarness({ found });
  const notices: string[] = [];
  const timers: (() => void)[] = [];
  const clock = {
    now: () => 0,
    wait: () => {
      const timer = Promise.withResolvers<void>();

      timers.push(timer.resolve);

      return timer.promise;
    },
  };
  const dependencies = {
    ...harness.dependencies,
    handsStore: createHandsStore(),
    solidStore: createSolidStore(),
    solidClock: clock,
    language: "en",
    showNotice: (text: string) => {
      notices.push(text);
    },
    checkSolidSupport: () => {},
  };
  const answer = (callId: string, argumentsObject: JsonObject) =>
    answerHandsToolCall({ callId, name: "hands", arguments: argumentsObject }, dependencies);
  const listIds = () => harness.drawingStore.getDrawings().map(({ drawing }) => drawing.id);
  const place = () =>
    listPlacements({
      drawingStore: harness.drawingStore,
      handsStore: dependencies.handsStore,
      readCanvasSize: () => ({ width: 1000, height: 1000 }),
      readVideoSize: () => ({ width: 1000, height: 1000 }),
      createStage: () => Promise.withResolvers<never>().promise,
      reportFailure: () => {},
      readTimeInMilliseconds: () => 5000,
      startRepeating: () => () => {},
    });

  const passDeadline = () => timers.forEach((resolve) => resolve());

  return { ...harness, dependencies, answer, listIds, place, notices, passDeadline };
}

describe("hands tool", () => {
  test("stands the hands on an invisible mark over the thing", async () => {
    const harness = createHandsHarness();

    const output = await harness.answer("call-1", TURN);

    expect(output).toMatchObject({ shown: [{ target: "knob", direction: "clockwise" }] });
    expect(harness.drawingStore.getDrawings()[0]?.drawing).toMatchObject({
      id: "call-1-hands-1",
      kind: "box",
      isAnchorOnly: true,
    });
  });

  test("says which thing is not in view", async () => {
    const harness = createHandsHarness([]);

    const output = await harness.answer("call-1", TURN);

    expect(output).toMatchObject({ missing: ["knob"] });
    expect(harness.listIds()).toEqual([]);
  });

  test("replaces the hands of an earlier call", async () => {
    const harness = createHandsHarness();

    await harness.answer("call-1", TURN);
    await harness.answer("call-2", {
      hands: [{ target: "knob", movement: "turn", direction: "counterclockwise" }],
    });

    expect(harness.listIds()).toEqual(["call-2-hands-1"]);
  });

  test("shows nothing when clear runs while the thing is being located", async () => {
    const harness = createHandsHarness();

    const pending = harness.answer("call-1", TURN);
    harness.dependencies.solidStore.markCleared();

    expect(await pending).toHaveProperty("error");
    expect(harness.listIds()).toEqual([]);
  });

  test("follows the tracked thing and hides when it is lost", async () => {
    const harness = createHandsHarness();
    await harness.answer("call-1", TURN);
    const [entry] = harness.drawingStore.getDrawings();
    const [before] = harness.place();

    if (entry?.drawing.kind !== "box") {
      throw new Error("The hands have no mark");
    }

    const { box } = entry.drawing;
    harness.drawingStore.updateDrawing({
      ...entry.drawing,
      box: { ...box, x: box.x + 100, width: box.width * 1.5 },
      turn: 0.2,
    });
    const [after] = harness.place();

    expect(after?.center.x).toBeGreaterThan(before?.center.x ?? 0);
    expect(after?.widthInPixels).toBeGreaterThan(before?.widthInPixels ?? 0);
    expect(after?.turnInRadians).toBe(0.2);

    harness.drawingStore.hideDrawing("call-1-hands-1");

    expect(harness.place()[0]?.opacity).toBe(0);
  });

  test("is never replaced, reused or colored by a mark of the same thing", async () => {
    const harness = createHandsHarness();
    await harness.answer("call-1", TURN);

    await answerOverlayToolCall(
      {
        callId: "call-2",
        name: "overlay",
        arguments: { items: [{ kind: "box", target: "knob" }] },
      },
      harness.dependencies,
    );
    const drawings = harness.drawingStore.getDrawings().map(({ drawing }) => drawing);

    expect(drawings.map((drawing) => drawing.id)).toEqual(["call-1-hands-1", "call-2-box-1"]);
    expect(drawings[0]?.color).toBeUndefined();
    expect(drawings[1]).not.toHaveProperty("isAnchorOnly");
    expect(harness.place()).toHaveLength(1);
  });

  test("answers a repeated call from the first one without asking again", async () => {
    const harness = createHandsHarness();

    const [first, second] = await Promise.all([
      harness.answer("call-1", TURN),
      harness.answer("call-2", TURN),
    ]);
    const third = await harness.answer("call-3", TURN);

    expect(second).toEqual(first);
    expect(third).toEqual(first);
    expect(harness.pointRequests).toHaveLength(1);
    expect(harness.listIds()).toEqual(["call-1-hands-1"]);
  });

  test("asks again for the same hands after clear", async () => {
    const harness = createHandsHarness();
    await harness.answer("call-1", TURN);

    harness.drawingStore.clearDrawings();
    await harness.answer("call-2", TURN);

    expect(harness.pointRequests).toHaveLength(2);
    expect(harness.listIds()).toEqual(["call-2-hands-1"]);
  });

  test("remembers a call without its key, camera or model, and drops it on request", async () => {
    const harness = createHandsHarness();
    await harness.answer("call-1", TURN);
    const show = harness.dependencies.handsStore.readShow();

    expect(Object.keys(show ?? {}).toSorted()).toEqual([
      "answer",
      "callId",
      "clearCount",
      "generation",
      "isSettled",
      "key",
    ]);
    expect(JSON.stringify([show, await show?.answer])).not.toContain(harness.dependencies.apiKey);

    harness.dependencies.handsStore.forgetShow();
    expect(harness.dependencies.handsStore.readShow()).toBeNull();

    await harness.answer("call-2", TURN);
    expect(harness.pointRequests).toHaveLength(2);
  });

  test("says it is still looking and then that the thing was not found", async () => {
    const harness = createHandsHarness([]);

    const pending = harness.answer("call-1", TURN);
    harness.passDeadline();

    expect(await pending).toMatchObject({ stillLooking: ["knob"] });
    await Bun.sleep(10);
    expect(harness.notices).toEqual(["Could not mark: knob."]);
  });

  test("keeps quiet about a late failure after clear", async () => {
    const harness = createHandsHarness([]);

    const pending = harness.answer("call-1", TURN);
    harness.passDeadline();
    await pending;
    harness.dependencies.solidStore.markCleared();
    await Bun.sleep(10);

    expect(harness.notices).toEqual([]);
  });
});
