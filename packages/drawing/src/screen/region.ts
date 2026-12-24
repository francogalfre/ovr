import type { PixelPoint, PixelSize } from "@ovr/contracts/overlay/schema";
import type { SketchPlacement } from "@ovr/contracts/sketch/schema";

import type { PixelBox } from "@ovr/drawing/overlay/schema";

const SIDE_INSET_IN_PIXELS = 16;

const NARROW_SCREEN_WIDTH_IN_PIXELS = 640;

const WIDE_HEADER = { insetInPixels: 80, maximumRatio: 0.15 } as const;

const NARROW_HEADER = { insetInPixels: 140, maximumRatio: 0.2 } as const;

const CONTROLS_INSET_IN_PIXELS = 176;

const MAXIMUM_CONTROLS_RATIO = 0.3;

const PLACEMENT_FRACTIONS = {
  center: { x: 0, y: 0, width: 1, height: 1 },
  left: { x: 0, y: 0, width: 0.5, height: 1 },
  right: { x: 0.5, y: 0, width: 0.5, height: 1 },
  top: { x: 0, y: 0, width: 1, height: 0.5 },
  bottom: { x: 0, y: 0.5, width: 1, height: 0.5 },
} as const satisfies Record<SketchPlacement, PixelBox>;

export function computeFreeArea(displaySize: PixelSize): PixelBox {
  const header = displaySize.width < NARROW_SCREEN_WIDTH_IN_PIXELS ? NARROW_HEADER : WIDE_HEADER;
  const top = Math.min(header.insetInPixels, displaySize.height * header.maximumRatio);
  const bottom = Math.min(CONTROLS_INSET_IN_PIXELS, displaySize.height * MAXIMUM_CONTROLS_RATIO);

  return {
    x: SIDE_INSET_IN_PIXELS,
    y: top,
    width: displaySize.width - 2 * SIDE_INSET_IN_PIXELS,
    height: displaySize.height - top - bottom,
  };
}

export function selectPlacementRegion(placement: SketchPlacement, area: PixelBox): PixelBox {
  const fraction = PLACEMENT_FRACTIONS[placement];

  return {
    x: area.x + fraction.x * area.width,
    y: area.y + fraction.y * area.height,
    width: fraction.width * area.width,
    height: fraction.height * area.height,
  };
}

export function centerRegionAt(spot: PixelPoint, size: PixelSize, area: PixelBox): PixelBox {
  const width = Math.min(size.width, area.width);
  const height = Math.min(size.height, area.height);
  const x = Math.max(area.x, Math.min(spot.x - width / 2, area.x + area.width - width));
  const y = Math.max(area.y, Math.min(spot.y - height / 2, area.y + area.height - height));

  return { x, y, width, height };
}
