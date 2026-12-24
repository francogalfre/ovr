// The tool a hand works with: a screwdriver, a spoon, a peg or a knife.
import {
  BoxGeometry,
  CapsuleGeometry,
  CylinderGeometry,
  Group,
  Mesh,
  SphereGeometry,
  Vector3,
  Matrix4,
} from "three";
import type { BufferGeometry, Material } from "three";

import type { Grasp, ToolName } from "@ovr/drawing/hands/holds/plain";

type ToolPart = { geometry: BufferGeometry; along: number; flatten?: number };

const BLADE = { start: 0.045, end: 0.16, width: 0.022, thickness: 0.002 } as const;

const PARTS = {
  screwdriver: () => [
    { geometry: facet(new CylinderGeometry(0.0158, 0.0158, 0.108, 8)), along: -0.012 },
    { geometry: new SphereGeometry(0.0158, 24, 12), along: -0.066 },
    { geometry: new CylinderGeometry(0.0172, 0.0172, 0.008, 24), along: 0.05 },
    { geometry: new CylinderGeometry(0.0048, 0.0048, 0.07, 16), along: 0.097 },
    { geometry: new CylinderGeometry(0.001, 0.0048, 0.01, 12), along: 0.137 },
  ],
  spoon: () => [
    { geometry: new CapsuleGeometry(0.0052, 0.15, 4, 12), along: 0.015 },
    {
      geometry: new SphereGeometry(0.019, 24, 16).scale(1, 1.45, 1),
      along: 0.118,
      flatten: 0.45,
    },
  ],
  peg: () => [
    { geometry: new CylinderGeometry(0.0095, 0.0095, 0.082, 32), along: 0.024 },
    { geometry: new CylinderGeometry(0.0125, 0.0125, 0.006, 32), along: -0.018 },
  ],
} satisfies Record<Exclude<ToolName, "knife">, () => ToolPart[]>;

export function buildTool(grasp: Grasp, material: Material): Group {
  const group = new Group();

  if (grasp.tool === "knife") {
    group.add(...buildKnife(grasp, material));
  } else if (grasp.tool !== null) {
    group.add(...PARTS[grasp.tool]().map((part) => placePart(grasp, material, part)));
  }

  return group;
}

function facet(geometry: BufferGeometry): BufferGeometry {
  const faceted = geometry.toNonIndexed();

  faceted.computeVertexNormals();

  return faceted;
}

function placePart(grasp: Grasp, material: Material, part: ToolPart): Mesh {
  const mesh = new Mesh(part.geometry, material);

  mesh.position.copy(grasp.point).addScaledVector(grasp.toolAxis, part.along);
  mesh.quaternion.setFromUnitVectors(new Vector3(0, 1, 0), grasp.toolAxis);
  mesh.scale.z = part.flatten ?? 1;

  return mesh;
}

function buildKnife(grasp: Grasp, material: Material): Mesh[] {
  const length = BLADE.end - BLADE.start;
  const edge = (grasp.edge ?? new Vector3(0, 1, 0)).clone();
  const along = grasp.toolAxis.clone();

  edge.addScaledVector(along, -edge.dot(along)).normalize();

  const handle = placePart(grasp, material, {
    geometry: new CapsuleGeometry(0.0115, 0.085, 4, 16),
    along: -0.004,
    flatten: 0.75,
  });
  const blade = new Mesh(facet(new BoxGeometry(BLADE.width, length, BLADE.thickness)), material);
  const tip = new Mesh(
    facet(new CylinderGeometry(0.0004, BLADE.width / 2, 0.03, 4).scale(1, 1, 0.1)),
    material,
  );
  const turn = new Matrix4().makeBasis(edge, along, new Vector3().crossVectors(edge, along));

  for (const [mesh, at] of [
    [blade, BLADE.start + length / 2],
    [tip, BLADE.end + 0.015],
  ] as const) {
    mesh.position.copy(grasp.point).addScaledVector(along, at);
    mesh.quaternion.setFromRotationMatrix(turn);
  }

  return [handle, blade, tip];
}
