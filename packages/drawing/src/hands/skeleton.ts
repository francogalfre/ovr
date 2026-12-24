import type { Vector3 } from "three";

import type { HandSide } from "@ovr/contracts/hands/schema";

export type FingerName = "thumb" | "index" | "middle" | "ring" | "pinky";

export const FINGERS: readonly FingerName[] = ["thumb", "index", "middle", "ring", "pinky"];

export const JOINT_NAMES = {
  thumb: ["thumb-metacarpal", "thumb-phalanx-proximal", "thumb-phalanx-distal", "thumb-tip"],
  index: buildChain("index"),
  middle: buildChain("middle"),
  ring: buildChain("ring"),
  pinky: buildChain("pinky"),
} satisfies Record<FingerName, readonly [string, ...string[]]>;

export type Skeleton = {
  readonly side: HandSide;
  readonly joints: ReadonlyMap<string, Vector3>;
};

function buildChain(finger: string): [string, ...string[]] {
  return [
    `${finger}-finger-metacarpal`,
    `${finger}-finger-phalanx-proximal`,
    `${finger}-finger-phalanx-intermediate`,
    `${finger}-finger-phalanx-distal`,
    `${finger}-finger-tip`,
  ];
}

export function radialSign(side: HandSide): number {
  return side === "right" ? -1 : 1;
}

export function readJoint(joints: ReadonlyMap<string, Vector3>, name: string): Vector3 {
  const joint = joints.get(name);

  if (joint === undefined) {
    throw new Error(`The hand has no joint ${name}`);
  }

  return joint;
}
