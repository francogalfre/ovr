import { z } from "zod";

import type { PoseReading, RoomPose, RoomVector } from "@ovr/drawing/room/geometry";

import type { EngineReality } from "@/room/binding";

const MATRIX_LENGTH = 16;

const LIMITED_STATUS = "LIMITED";

const VectorSchema = z.object({ x: z.number(), y: z.number(), z: z.number() });

const PoseSchema = z.object({
  position: VectorSchema,
  rotation: VectorSchema.extend({ w: z.number() }),
  intrinsics: z.array(z.number()).or(z.instanceof(Float32Array)),
  trackingStatus: z.string(),
});

const PointSchema = z.object({
  position: VectorSchema,
  confidence: z.number().optional(),
});

const PointsSchema = z.object({
  worldPoints: z.array(PointSchema),
});

export function readPose(reality: EngineReality | undefined): PoseReading | null {
  const parsed = PoseSchema.safeParse(reality);

  if (!parsed.success || parsed.data.intrinsics.length !== MATRIX_LENGTH) {
    return null;
  }

  const { position, rotation, intrinsics, trackingStatus } = parsed.data;
  const pose: RoomPose = {
    position: [position.x, position.y, position.z],
    rotation: [rotation.x, rotation.y, rotation.z, rotation.w],
    projection: Array.from(intrinsics),
  };

  return { pose, isTracking: trackingStatus !== LIMITED_STATUS };
}

export function readWorldPoints(reality: EngineReality | undefined): readonly RoomVector[] {
  const parsed = PointsSchema.safeParse(reality);

  if (!parsed.success) {
    return [];
  }

  return parsed.data.worldPoints
    .filter(({ confidence }) => (confidence ?? 1) > 0)
    .map(({ position }) => [position.x, position.y, position.z]);
}
