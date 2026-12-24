import type { RoomVector, SpreadRequest } from "@ovr/drawing/room/geometry";

import { rotate } from "@ovr/drawing/room/cast";
import { SPACING_RATIO } from "@/room/limits";

export function spreadSideways({ view, widths }: SpreadRequest): RoomVector[] {
  const [horizontal, , depth] = rotate(view.rotation, [1, 0, 0]);
  const length = Math.hypot(horizontal, depth) || 1;
  const step = Math.max(...widths, 0) * SPACING_RATIO;

  return widths.map((_width, index) => {
    const offset = (index - (widths.length - 1) / 2) * step;

    return [(horizontal / length) * offset, 0, (depth / length) * offset];
  });
}

export function turnToward(viewer: RoomVector, spot: RoomVector): number {
  return Math.atan2(viewer[0] - spot[0], viewer[2] - spot[2]);
}
