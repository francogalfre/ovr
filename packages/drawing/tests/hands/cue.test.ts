import { describe, expect, test } from "bun:test";
import { Vector3 } from "three";

import { HandsArgumentsSchema } from "@ovr/contracts/hands/schema";
import type { HandAction } from "@ovr/contracts/hands/schema";

import { buildCue } from "@ovr/drawing/hands/cue";
import { measureTap } from "@ovr/drawing/hands/motion/acts";
import { PRESS_SECONDS } from "@ovr/drawing/hands/motion/timing";
import type { Target } from "@ovr/drawing/hands/schema";

const TARGET: Target = {
  radius: 0.03,
  halfHeight: 0.02,
  room: 1,
  axis: new Vector3(0, 0, 1),
  from: new Vector3(0.5, -0.8, 0.2),
};

function actionOf(movement: string): HandAction {
  const [action] = HandsArgumentsSchema.parse({ hands: [{ target: "thing", movement }] }).hands;

  if (action === undefined) {
    throw new Error("No action");
  }

  return action;
}

describe("hands cues", () => {
  test("points a tapered arrow toward the thing when pushing into it", () => {
    const cue = buildCue(actionOf("push"), TARGET);
    const [tail, tip] = cue?.points ?? [];

    expect(cue?.isTapered).toBe(true);
    expect(tip?.length()).toBeLessThan(tail?.length() ?? 0);
  });

  test.each(["slide", "lift", "place"])("draws a straight arrow for %s", (movement) => {
    expect(buildCue(actionOf(movement), TARGET)?.points).toHaveLength(2);
  });

  test("opens the tap ring once per press, only after the finger lands", () => {
    expect(measureTap(0)).toBeNull();
    expect(measureTap(PRESS_SECONDS * 0.5)).toBeGreaterThan(0);
    expect(measureTap(PRESS_SECONDS * 0.9)).toBeNull();
  });
});
