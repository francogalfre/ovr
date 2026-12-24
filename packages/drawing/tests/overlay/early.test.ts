import { describe, expect, test } from "bun:test";

import type { LiveToolCall } from "@ovr/contracts/live/contract";
import type { PointFound } from "@ovr/contracts/point/schema";

import { createMarkClaims } from "@ovr/drawing/overlay/claims";
import type { OverlayToolDependencies } from "@ovr/drawing/overlay/schema";
import { answerOverlayToolCall } from "@ovr/drawing/overlay/tool";
import { createHarness, pointFound } from "@ovr/drawing/tests/overlay/harness";

const MAXIMUM_WAIT_IN_MILLISECONDS = 2_000;

const HAMMER = pointFound("the hammer", 500, 500, [400, 400, 600, 600]);

function callFor(callId: string, target: string): LiveToolCall {
  return { callId, name: "overlay", arguments: { items: [{ kind: "box", target }] } };
}

function settle(): Promise<void> {
  return new Promise((resolve) => {
    setTimeout(resolve, 5);
  });
}

async function waitUntil(
  hasHappened: () => boolean,
  deadline = performance.now() + MAXIMUM_WAIT_IN_MILLISECONDS,
): Promise<void> {
  if (hasHappened() || performance.now() >= deadline) {
    return;
  }

  await settle();
  await waitUntil(hasHappened, deadline);
}

function startSlow(overrides: Partial<OverlayToolDependencies> = {}) {
  const harness = createHarness();
  const lookup = Promise.withResolvers<{ found: PointFound[] }>();
  const notices: string[] = [];
  const waits: number[] = [];
  const dependencies: OverlayToolDependencies = {
    ...harness.dependencies,
    claims: createMarkClaims(),
    language: "es-AR",
    findPoints: () => lookup.promise,
    answerWithinInMilliseconds: 3000,
    wait: async (milliseconds) => {
      waits.push(milliseconds);
    },
    showNotice: (text) => {
      notices.push(text);
    },
    ...overrides,
  };
  const drawn = () => harness.drawingStore.getDrawings().map((entry) => entry.drawing.id);

  return { harness, lookup, notices, waits, dependencies, drawn };
}

describe("overlay answers within its time", () => {
  test("says it is still looking and draws the mark when it arrives", async () => {
    const slow = startSlow();

    const output = await answerOverlayToolCall(callFor("a", "the hammer"), slow.dependencies);

    expect(slow.waits).toEqual([3000]);
    expect(output).toMatchObject({ drawn: [], missing: [], stillLooking: ["the hammer"] });
    expect(slow.drawn()).toEqual([]);

    slow.lookup.resolve({ found: [HAMMER] });
    await waitUntil(() => slow.drawn().length > 0);

    expect(slow.drawn()).toEqual(["a-box-1"]);
    expect(slow.notices).toEqual([]);
  });

  test("tells the user in their language when a late target is not found", async () => {
    const slow = startSlow();

    await answerOverlayToolCall(callFor("a", "the hammer"), slow.dependencies);
    slow.lookup.resolve({ found: [] });
    await waitUntil(() => slow.notices.length > 0);

    expect(slow.notices).toEqual(["No pude marcar: the hammer."]);
  });

  test("tells the user when the late lookup fails", async () => {
    const slow = startSlow({ language: "en-US" });

    await answerOverlayToolCall(callFor("a", "the hammer"), slow.dependencies);
    slow.lookup.reject(new Error("Gemini answer request failed (status 503)"));
    await waitUntil(() => slow.notices.length > 0);

    expect(slow.notices).toEqual(["Could not mark: the hammer."]);
  });

  test.each([
    ["the session stopped", { isCurrentSession: () => false }],
    ["the camera changed", { isSameCamera: () => false }],
  ])("drops a late mark after %s", async (_reason, overrides) => {
    const slow = startSlow(overrides);

    await answerOverlayToolCall(callFor("a", "the hammer"), slow.dependencies);
    slow.lookup.resolve({ found: [HAMMER] });
    await settle();

    expect(slow.drawn()).toEqual([]);
    expect(slow.notices).toEqual([]);
  });

  test("drops a late mark after a clear", async () => {
    let clearCount = 0;
    const slow = startSlow({ solidStore: { readClearCount: () => clearCount } });

    await answerOverlayToolCall(callFor("a", "the hammer"), slow.dependencies);
    clearCount += 1;
    slow.lookup.resolve({ found: [HAMMER] });
    await settle();

    expect(slow.drawn()).toEqual([]);
  });

  test("drops a late mark when a newer call marked the same thing", async () => {
    const slow = startSlow();

    await answerOverlayToolCall(callFor("a", "the hammer"), slow.dependencies);
    const { answerWithinInMilliseconds: _unused, ...untimed } = slow.dependencies;

    await answerOverlayToolCall(callFor("b", "hammer"), {
      ...untimed,
      findPoints: async () => ({ found: [pointFound("hammer", 500, 500, [400, 400, 600, 600])] }),
    });
    slow.lookup.resolve({ found: [HAMMER] });
    await settle();

    expect(slow.drawn()).toEqual(["b-box-1"]);
    expect(slow.notices).toEqual([]);
  });

  test("answers with the marks when they are found in time", async () => {
    const slow = startSlow({
      wait: () => new Promise(() => undefined),
      findPoints: async () => ({ found: [HAMMER] }),
    });

    const output = await answerOverlayToolCall(callFor("a", "the hammer"), slow.dependencies);

    expect(output).toEqual({ drawn: ["a-box-1"], missing: [] });
  });
});
