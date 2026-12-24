import type {
  CanvasPoint,
  RoomPose,
  RoomRay,
  RoomRotation,
  RoomVector,
} from "@ovr/drawing/room/geometry";

export function rotate(rotation: RoomRotation, vector: RoomVector): RoomVector {
  const [x, y, z, w] = rotation;
  const [vx, vy, vz] = vector;
  const tx = 2 * (y * vz - z * vy);
  const ty = 2 * (z * vx - x * vz);
  const tz = 2 * (x * vy - y * vx);

  return [
    vx + w * tx + (y * tz - z * ty),
    vy + w * ty + (z * tx - x * tz),
    vz + w * tz + (x * ty - y * tx),
  ];
}

export function castRay(pose: RoomPose, point: CanvasPoint): RoomRay {
  const [horizontalScale = 1, verticalScale = 1] = [pose.projection[0], pose.projection[5]];
  const [horizontalOffset = 0, verticalOffset = 0] = [pose.projection[8], pose.projection[9]];
  const local: RoomVector = [
    (point.horizontal * 2 - 1 + horizontalOffset) / horizontalScale,
    (1 - point.vertical * 2 + verticalOffset) / verticalScale,
    -1,
  ];

  return { origin: pose.position, direction: rotate(pose.rotation, local) };
}

export function projectToCanvas(pose: RoomPose, spot: RoomVector): CanvasPoint | null {
  const [x, y, z, w] = pose.rotation;
  const [px, py, pz] = pose.position;
  const offset: RoomVector = [spot[0] - px, spot[1] - py, spot[2] - pz];
  const [localX, localY, localZ] = rotate([-x, -y, -z, w], offset);

  if (localZ >= 0) {
    return null;
  }

  const [horizontalScale = 1, verticalScale = 1] = [pose.projection[0], pose.projection[5]];
  const [horizontalOffset = 0, verticalOffset = 0] = [pose.projection[8], pose.projection[9]];
  const horizontal = (horizontalScale * localX) / -localZ - horizontalOffset;
  const vertical = (verticalScale * localY) / -localZ - verticalOffset;

  return { horizontal: (horizontal + 1) / 2, vertical: (1 - vertical) / 2 };
}

export function measureDistance(first: RoomVector, second: RoomVector): number {
  return Math.hypot(first[0] - second[0], first[1] - second[1], first[2] - second[2]);
}
