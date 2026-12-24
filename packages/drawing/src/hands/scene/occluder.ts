// The thing itself, drawn only into depth, so fingers that go behind it fade.
import { BoxGeometry, CylinderGeometry, DoubleSide, Mesh, MeshBasicMaterial, Vector3 } from "three";
import type { BufferGeometry } from "three";

import type { Movement } from "@ovr/contracts/hands/schema";

import type { Target } from "@ovr/drawing/hands/place";

const SEGMENT_COUNT = 48;

const SHEET_DEPTH_IN_METERS = 0.001;

const DEPTH_ONLY = new MeshBasicMaterial({ side: DoubleSide });

type Blocker = { geometry: BufferGeometry; depth: number; normal?: Vector3 };

const BLOCKERS = new Map<Movement, (radius: number) => Blocker>([
  [
    "turn",
    (radius) => ({
      geometry: new CylinderGeometry(radius * 0.94, radius * 0.94, radius, SEGMENT_COUNT),
      depth: radius / 2 + 0.003,
    }),
  ],
  [
    "hold",
    (radius) => ({
      geometry: new CylinderGeometry(radius * 0.75, radius * 0.75, radius * 2.4, SEGMENT_COUNT),
      depth: 0,
    }),
  ],
  [
    "stir",
    (radius) => ({
      geometry: new CylinderGeometry(radius, radius, radius * 1.4, SEGMENT_COUNT, 1, true),
      depth: radius * 0.7,
    }),
  ],
  ["press", buildSheet],
  ["push", buildSheet],
  ["insert", buildSheet],
]);

function buildSheet(radius: number): Blocker {
  const geometry = new BoxGeometry(radius * 3, radius * 3, SHEET_DEPTH_IN_METERS);

  return { geometry, depth: 0.005, normal: new Vector3(0, 0, 1) };
}

export function buildOccluder(movement: Movement, target: Target): Mesh | null {
  if (movement === "pull") {
    const bar = new BoxGeometry(target.radius * 2.2, 0.009, SHEET_DEPTH_IN_METERS);

    return new Mesh(bar, DEPTH_ONLY);
  }

  const blocker = BLOCKERS.get(movement)?.(target.radius);

  if (blocker === undefined) {
    return null;
  }

  const mesh = new Mesh(blocker.geometry, DEPTH_ONLY);
  const axis = target.axis.clone().normalize();

  mesh.position.copy(axis).multiplyScalar(-blocker.depth);
  mesh.quaternion.setFromUnitVectors(blocker.normal ?? new Vector3(0, 1, 0), axis);

  return mesh;
}
