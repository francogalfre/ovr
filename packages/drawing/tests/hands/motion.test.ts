import { describe, expect, test } from "bun:test";

import { MOVEMENTS } from "@ovr/contracts/hands/limits";
import { HandsArgumentsSchema } from "@ovr/contracts/hands/schema";
import type { HandAction, HandSide, Movement } from "@ovr/contracts/hands/schema";

import { buildGrasp } from "@ovr/drawing/hands/grasp";
import { GRIP_POSES, tipOf } from "@ovr/drawing/hands/grips";
import { buildMotion } from "@ovr/drawing/hands/motion/build";
import type { Motion } from "@ovr/drawing/hands/motion/schema";
import { placeTarget } from "@ovr/drawing/hands/place";
import { FINGER_LIMITS, THUMB_LIMITS } from "@ovr/drawing/hands/pose";
import type { Pose } from "@ovr/drawing/hands/schema";
import { radialSign, readJoint } from "@ovr/drawing/hands/skeleton";
import { loadSkeleton } from "@ovr/drawing/tests/hands/skeleton";

const SIDES: readonly HandSide[] = ["left", "right"];

const FRAME_SECONDS = 1 / 60;

const SKELETONS = { left: loadSkeleton("left"), right: loadSkeleton("right") };

type Scene = { movement: Movement; hand: HandSide; direction?: string };

type Played = { action: HandAction; motion: Motion };

function buildScene(scene: Scene): Played {
  const [action] = HandsArgumentsSchema.parse({
    hands: [{ target: "thing", ...scene }],
  }).hands;

  if (action === undefined) {
    throw new Error("The scene has no hand");
  }

  const { target } = placeTarget({
    action,
    box: { x: 140, y: 340, width: 110, height: 110 },
    picture: { width: 390, height: 844 },
  });
  const grasp = buildGrasp({ skeleton: SKELETONS[action.hand], action, radius: target.radius });

  return { action, motion: buildMotion({ action, grasp, target, atLeastSeconds: 0 }) };
}

function listTimes(motion: Motion): number[] {
  const count = Math.floor(motion.seconds / FRAME_SECONDS) - 1;

  return Array.from({ length: count }, (_value, index) => (index + 1) * FRAME_SECONDS);
}

function expectInside(pose: Pose): void {
  for (const finger of [pose.index, pose.middle, pose.ring, pose.pinky]) {
    for (const [at, angle] of finger.entries()) {
      expect(angle).toBeGreaterThanOrEqual(FINGER_LIMITS[at]?.[0] ?? 0);
      expect(angle).toBeLessThanOrEqual(FINGER_LIMITS[at]?.[1] ?? 0);
    }
  }

  for (const [at, angle] of pose.thumb.entries()) {
    expect(angle).toBeGreaterThanOrEqual(THUMB_LIMITS[at]?.[0] ?? 0);
    expect(angle).toBeLessThanOrEqual(THUMB_LIMITS[at]?.[1] ?? 0);
  }
}

describe("hand model", () => {
  test("has each thumb toward its own side", () => {
    for (const side of SIDES) {
      const tip = readJoint(SKELETONS[side].joints, "thumb-tip");

      expect(tip.x * radialSign(side)).toBeGreaterThan(0);
    }
  });

  test("keeps neighbouring fingertips apart in every grip", () => {
    for (const side of SIDES) {
      for (const [grip, pose] of Object.entries(GRIP_POSES)) {
        const tips = (["index", "middle", "ring", "pinky"] as const).map((finger) =>
          tipOf(SKELETONS[side], pose, finger),
        );
        const gaps = tips.slice(1).map((tip, index) => tip.distanceTo(tips[index] ?? tip));

        expect({ grip, isApart: Math.min(...gaps) > 0.009 }).toEqual({ grip, isApart: true });
      }
    }
  });
});

describe("hand movements", () => {
  for (const movement of MOVEMENTS) {
    for (const hand of SIDES) {
      test(`${movement} with the ${hand} hand never jumps nor bends past a joint`, () => {
        const { motion } = buildScene({ movement, hand });
        let before = motion.at(0);

        expect(before.opacity).toBe(0);

        for (const time of listTimes(motion)) {
          const now = motion.at(time);

          expect(now.position.distanceTo(before.position)).toBeLessThan(0.012);
          expect(now.rotation.angleTo(before.rotation)).toBeLessThan(0.09);
          expectInside(now.pose);
          before = now;
        }
      });
    }
  }

  for (const hand of SIDES) {
    test(`turns the ${hand} hand the way it was asked, seen from the front`, () => {
      for (const [direction, sign] of [
        ["clockwise", -1],
        ["counterclockwise", 1],
      ] as const) {
        const { motion } = buildScene({ movement: "turn", hand, direction });
        const start = motion.at(motion.actStart + 0.3).position;
        const end = motion.at(motion.actStart + 0.7).position;

        expect(Math.sign(start.x * end.y - start.y * end.x)).toBe(sign);
      }
    });
  }
});
