// Puts a hand model in one frame: wrist at the origin, fingers up y, thumb toward its own side.
import { Matrix4, Vector3 } from "three";

import type { HandSide } from "@ovr/contracts/hands/schema";

import { radialSign, readJoint } from "@ovr/drawing/hands/skeleton";

export function canonicalMatrix(joints: ReadonlyMap<string, Vector3>, side: HandSide): Matrix4 {
  const at = (name: string): Vector3 => readJoint(joints, name).clone();
  const wrist = at("wrist");
  const y = at("middle-finger-phalanx-proximal").sub(wrist).normalize();
  const x = at("index-finger-phalanx-proximal")
    .sub(at("pinky-finger-phalanx-proximal"))
    .multiplyScalar(radialSign(side));

  x.addScaledVector(y, -x.dot(y)).normalize();

  return new Matrix4()
    .makeBasis(x, y, new Vector3().crossVectors(x, y))
    .setPosition(wrist)
    .invert();
}
