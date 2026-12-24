// The tool a hand works with: a screwdriver, a spoon, a peg or a knife.
import {
  BufferGeometry,
  CapsuleGeometry,
  CylinderGeometry,
  Float32BufferAttribute,
  Group,
  Matrix4,
  Mesh,
  SphereGeometry,
  Vector3,
} from "three";
import type { Material } from "three";

import type { Grasp, ToolName } from "@ovr/drawing/hands/holds/schema";
import type { ToolPart } from "@ovr/drawing/hands/model/schema";

const BLADE_SAMPLE_COUNT = 16;

const BLADE = { start: 0.046, end: 0.18, width: 0.032, thickness: 0.003 } as const;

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

export function buildTool(grasp: Grasp, material: Material, bladeMaterial: Material): Group {
  const group = new Group();

  if (grasp.tool === "knife") {
    group.add(...buildKnife(grasp, material, bladeMaterial));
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

// Straight spine, curved cutting edge rising to a point: x is toward the edge, y along the knife.
function drawBlade(): BufferGeometry {
  const half = BLADE.width / 2;
  const face = BLADE.thickness / 2;
  const corners = Array.from({ length: BLADE_SAMPLE_COUNT + 1 }, (_value, index) => {
    const along = index / BLADE_SAMPLE_COUNT;
    const tip = -half * 0.5;
    const spine = -half + (tip + half) * Math.max(0, (along - 0.75) / 0.25) ** 2;
    const edge = half + (tip - half) * Math.max(0, (along - 0.55) / 0.45) ** 2;
    const y = BLADE.start + (BLADE.end - BLADE.start) * along;

    return [spine, y, face, edge, y, face, spine, y, -face, edge, y, -face];
  });
  const indices = Array.from({ length: BLADE_SAMPLE_COUNT }, (_value, index) => {
    const at = index * 4;
    const sides = [
      [0, 1],
      [3, 2],
      [1, 3],
      [2, 0],
    ] as const;

    return sides.flatMap(([from, to]) => [
      at + from,
      at + to,
      at + 4 + to,
      at + from,
      at + 4 + to,
      at + 4 + from,
    ]);
  });
  const blade = new BufferGeometry();

  blade.setAttribute("position", new Float32BufferAttribute(corners.flat(), 3));
  blade.setIndex(indices.flat());

  return blade;
}

function buildKnife(grasp: Grasp, handleMaterial: Material, bladeMaterial: Material): Mesh[] {
  const edge = (grasp.edge ?? new Vector3(0, 1, 0)).clone();
  const along = grasp.toolAxis.clone();

  edge.addScaledVector(along, -edge.dot(along)).normalize();

  const handle = [
    { geometry: new CapsuleGeometry(0.0125, 0.11, 4, 16), along: -0.026, flatten: 0.7 },
    { geometry: new CylinderGeometry(0.015, 0.015, 0.008, 24), along: 0.044, flatten: 0.6 },
  ].map((part) => placePart(grasp, handleMaterial, part));
  const blade = new Mesh(facet(drawBlade()), bladeMaterial);
  const turn = new Matrix4().makeBasis(edge, along, new Vector3().crossVectors(edge, along));

  blade.position.copy(grasp.point);
  blade.quaternion.setFromRotationMatrix(turn);

  return [...handle, blade];
}
