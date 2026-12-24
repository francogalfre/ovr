import { readFileSync } from "node:fs";

import { Vector3 } from "three";
import { z } from "zod";

import type { HandSide } from "@ovr/contracts/hands/schema";

import { canonicalMatrix } from "@ovr/drawing/hands/canonical";
import type { Skeleton } from "@ovr/drawing/hands/skeleton";

const HEADER_BYTES = 20;

const ModelSchema = z.object({
  nodes: z.array(
    z.object({
      name: z.string(),
      translation: z.tuple([z.number(), z.number(), z.number()]).optional(),
    }),
  ),
});

export function loadSkeleton(side: HandSide): Skeleton {
  const path = new URL(`../../../../applications/web/public/hands/${side}.glb`, import.meta.url);
  const file = readFileSync(path);
  const length = file.readUInt32LE(12);
  const text = file.subarray(HEADER_BYTES, HEADER_BYTES + length).toString();
  const { nodes } = ModelSchema.parse(JSON.parse(text));
  const raw = new Map(
    nodes.flatMap(({ name, translation }) =>
      translation === undefined ? [] : [[name, new Vector3(...translation)] as const],
    ),
  );
  const canonical = canonicalMatrix(raw, side);
  const joints = new Map([...raw].map(([name, point]) => [name, point.applyMatrix4(canonical)]));

  return { side, joints };
}
