import { Quaternion, Vector3 } from "three";

import { clampPose } from "@ovr/drawing/hands/pose";
import type { FingerAngles, Pose, ThumbAngles } from "@ovr/drawing/hands/pose";
import { FINGERS, JOINT_NAMES, radialSign, readJoint } from "@ovr/drawing/hands/skeleton";
import type { FingerName, Skeleton } from "@ovr/drawing/hands/skeleton";
import { DEGREES, buildBasis, quaternionOf, turnBasis } from "@ovr/drawing/hands/vector";
import type { Basis } from "@ovr/drawing/hands/vector";

export type Bone = { readonly position: Vector3; readonly rotation: Quaternion };

export type PosedHand = ReadonlyMap<string, Bone>;

type Chain = { bases: readonly Basis[]; hint: Vector3; names: readonly [string, ...string[]] };

export function solvePose(skeleton: Skeleton, pose: Pose): PosedHand {
  const wrist = readJoint(skeleton.joints, "wrist").clone();
  const bones = new Map<string, Bone>([["wrist", { position: wrist, rotation: new Quaternion() }]]);
  const limited = clampPose(pose);

  for (const finger of FINGERS) {
    solveChain(skeleton, buildChainBases(skeleton, finger, limited), bones);
  }

  return bones;
}

export function solveJoint(skeleton: Skeleton, pose: Pose, name: string): Vector3 {
  const bone = solvePose(skeleton, pose).get(name);

  if (bone === undefined) {
    throw new Error(`The hand has no bone ${name}`);
  }

  return bone.position.clone();
}

function buildChainBases(skeleton: Skeleton, finger: FingerName, pose: Pose): Chain {
  const names = JOINT_NAMES[finger];
  const radial = radialSign(skeleton.side);

  if (finger === "thumb") {
    const hint = new Vector3(0.85 * radial, 0, 0.5);

    return { names, hint, bases: buildThumbBases(pose.thumb, radial) };
  }

  const bases = buildFingerBases(skeleton, names, pose[finger]);

  return { names, hint: new Vector3(0, 0, 1), bases };
}

function solveChain(
  skeleton: Skeleton,
  { names, hint, bases }: Chain,
  bones: Map<string, Bone>,
): void {
  const rest = (name: string): Vector3 => readJoint(skeleton.joints, name);
  let position = rest(names[0]).clone();

  names.forEach((name, index) => {
    const next = names[index + 1];
    const previous = names[index - 1] ?? name;
    const along =
      next === undefined
        ? rest(name).clone().sub(rest(previous))
        : rest(next).clone().sub(rest(name));
    const length = along.length();
    const posed = bases[Math.min(index, bases.length - 1)];

    if (posed === undefined) {
      return;
    }

    const restRotation = quaternionOf(buildBasis(along, hint));
    const rotation = quaternionOf(posed).multiply(restRotation.invert());

    bones.set(name, { position: position.clone(), rotation });
    position = position.clone().addScaledVector(posed.y, length);
  });
}

function buildFingerBases(
  skeleton: Skeleton,
  names: readonly string[],
  [bend, spread, middle, end]: FingerAngles,
): Basis[] {
  const [base = "", first = ""] = names;
  const along = readJoint(skeleton.joints, first).clone().sub(readJoint(skeleton.joints, base));
  const up = new Vector3(0, 0, 1);
  const palm = buildBasis(along, up);
  const knuckle = buildBasis(along.clone().setZ(0), up);
  const radial = radialSign(skeleton.side);
  const spreading = turnBasis(knuckle, knuckle.z, -radial * spread * DEGREES);
  const proximal = turnBasis(spreading, spreading.x, -bend * DEGREES);
  const intermediate = turnBasis(proximal, proximal.x, -middle * DEGREES);
  const distal = turnBasis(intermediate, intermediate.x, -end * DEGREES);

  return [palm, proximal, intermediate, distal];
}

function buildThumbBases([out, fore, roll, knuckle, end]: ThumbAngles, radial: number): Basis[] {
  const along = new Vector3(
    radial * Math.sin(out * DEGREES) * Math.cos(fore * DEGREES),
    Math.cos(out * DEGREES) * Math.cos(fore * DEGREES),
    -Math.sin(fore * DEGREES),
  );
  const side = buildBasis(along, new Vector3(0.85 * radial, 0, 0.5));
  const base = turnBasis(side, side.y, radial * roll * DEGREES);
  const second = turnBasis(base, base.x, -knuckle * DEGREES);
  const third = turnBasis(second, second.x, -end * DEGREES);

  return [base, second, third];
}
