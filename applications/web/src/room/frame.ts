import type { RoomPose } from "@ovr/drawing/room/geometry";
import type { PixelSize } from "@ovr/contracts/overlay/schema";

import type { RoomPlacement } from "@/room/schema/paint";

export type RoomFrame = {
  placements: readonly RoomPlacement[];
  pose: RoomPose;
  canvasSize: PixelSize;
};

export function describeRoomFrame({ placements, pose, canvasSize }: RoomFrame): string {
  if (placements.length === 0) {
    return "empty";
  }

  const placed = placements.map(({ model, panel: _panel, ...rest }) => [model.uuid, rest]);
  const toward = placements.map(({ panel }) => panel?.toward);

  return JSON.stringify([placed, toward, pose, canvasSize]);
}
