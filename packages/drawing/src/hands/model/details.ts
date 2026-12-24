// Marks, in the rest hand, where the nails and the knuckle creases are, for the material to shade.
import { BufferAttribute, Vector3 } from "three";
import type { BufferGeometry } from "three";

import { FINGERS, JOINT_NAMES, radialSign, readJoint } from "@ovr/drawing/hands/skeleton";
import type { FingerName, Skeleton } from "@ovr/drawing/hands/skeleton";
import { buildBasis } from "@ovr/drawing/hands/vector";

const NAIL_HALF_WIDTH_IN_METERS = 0.0058;

const CREASE_REACH_IN_METERS = 0.02;

const NO_NAIL = 9;

type Vertex = { point: Vector3; facing: Vector3; bone: string };

export function paintDetails(
  geometry: BufferGeometry,
  skeleton: Skeleton,
  order: readonly string[],
): void {
  const position = geometry.getAttribute("position");
  const normal = geometry.getAttribute("normal");
  const skinIndex = geometry.getAttribute("skinIndex");
  const nails = new Float32Array(position.count * 3).fill(NO_NAIL);
  const creases = new Float32Array(position.count);

  for (let at = 0; at < position.count; at += 1) {
    const vertex = {
      point: new Vector3().fromBufferAttribute(position, at),
      facing: new Vector3().fromBufferAttribute(normal, at),
      bone: order[skinIndex.getX(at)] ?? "",
    };

    for (const finger of FINGERS.filter((name) => JOINT_NAMES[name].includes(vertex.bone))) {
      const nail = measureNail(skeleton, finger, vertex);

      if (nail !== null) {
        nails.set(nail, at * 3);
      }

      creases[at] = measureCrease(skeleton, finger, vertex);
    }
  }

  geometry.setAttribute("nail", new BufferAttribute(nails, 3));
  geometry.setAttribute("crease", new BufferAttribute(creases, 1));
}

function selectHint(skeleton: Skeleton, finger: FingerName): Vector3 {
  if (finger === "thumb") {
    return new Vector3(0.85 * radialSign(skeleton.side), 0, 0.5);
  }

  return new Vector3(0, 0, 1);
}

function measureNail(
  skeleton: Skeleton,
  finger: FingerName,
  vertex: Vertex,
): [number, number, number] | null {
  const names = JOINT_NAMES[finger];
  const lastTwo = names.slice(-2);
  const [base = "", tip = ""] = lastTwo;

  if (!lastTwo.includes(vertex.bone)) {
    return null;
  }

  const start = readJoint(skeleton.joints, base);
  const along = readJoint(skeleton.joints, tip).clone().sub(start);
  const length = along.length();
  const frame = buildBasis(along, selectHint(skeleton, finger));
  const offset = vertex.point.clone().sub(start);

  return [
    offset.dot(frame.x) / NAIL_HALF_WIDTH_IN_METERS,
    (offset.dot(frame.y) - length * 0.66) / (length * 0.36),
    vertex.facing.dot(frame.z),
  ];
}

function measureCrease(skeleton: Skeleton, finger: FingerName, vertex: Vertex): number {
  const names = JOINT_NAMES[finger];
  const knuckles = finger === "thumb" ? [1, 2] : [1, 2, 3];

  return knuckles.reduce((deepest, at) => {
    const joint = readJoint(skeleton.joints, names[at] ?? "");

    if (vertex.point.distanceTo(joint) >= CREASE_REACH_IN_METERS) {
      return deepest;
    }

    const along = readJoint(skeleton.joints, names[at + 1] ?? "")
      .clone()
      .sub(joint);
    const frame = buildBasis(along, selectHint(skeleton, finger));
    const step = vertex.point.clone().sub(joint).dot(frame.y);
    const lines =
      Math.exp(-((step / 0.0016) ** 2)) + 0.6 * Math.exp(-(((step - 0.0042) / 0.0012) ** 2));

    return Math.max(deepest, lines * Math.max(0, vertex.facing.dot(frame.z)));
  }, 0);
}
