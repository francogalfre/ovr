import type { Group, Mesh, Vector3 } from "three";
import type { BufferGeometry } from "three";

import type { Pose, Skeleton } from "@ovr/drawing/hands/schema";

export type Vertex = { point: Vector3; facing: Vector3; bone: string };

export type Vertices = {
  positions: number[][];
  normals: number[][];
  bones: number[][];
  weights: number[][];
};

export type ToolPart = { geometry: BufferGeometry; along: number; flatten?: number };

export type HandAsset = {
  readonly skeleton: Skeleton;
  readonly geometry: BufferGeometry;
  readonly order: readonly string[];
  readonly loop: readonly Vector3[];
};

export type HandRig = { readonly group: Group; pose: (pose: Pose) => void };

export type Arm = { readonly mesh: Mesh; aim: (direction: Vector3) => void };
