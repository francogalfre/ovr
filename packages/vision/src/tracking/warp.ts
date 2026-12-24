import type { PixelPoint } from "@ovr/contracts/overlay/schema";

import { SOURCE_CROP_RATIO } from "@ovr/vision/tracking/limits";
import { invertPose } from "@ovr/vision/tracking/pose";
import type {
  GrayFrame,
  GrayPatch,
  Pose,
  SourceCrop,
  TrackedPatch,
} from "@ovr/vision/tracking/schema";

export function cropSource(frame: GrayFrame, center: PixelPoint, patchSize: number): SourceCrop {
  const side = Math.round(patchSize * SOURCE_CROP_RATIO);
  const left = Math.max(0, Math.round(center.x - side / 2));
  const top = Math.max(0, Math.round(center.y - side / 2));
  const width = Math.min(frame.width, left + side) - left;
  const height = Math.min(frame.height, top + side) - top;
  const pixels = new Uint8Array(width * height);

  for (let row = 0; row < height; row += 1) {
    const start = (top + row) * frame.width + left;

    pixels.set(frame.pixels.subarray(start, start + width), row * width);
  }

  return { left, top, width, height, pixels };
}

function sample({ width, height, pixels }: SourceCrop, x: number, y: number): number {
  const column = Math.min(width - 2, Math.max(0, Math.floor(x)));
  const row = Math.min(height - 2, Math.max(0, Math.floor(y)));
  const right = Math.min(1, Math.max(0, x - column));
  const down = Math.min(1, Math.max(0, y - row));
  const index = row * width + column;
  const above = (pixels[index] ?? 0) * (1 - right) + (pixels[index + 1] ?? 0) * right;
  const below =
    (pixels[index + width] ?? 0) * (1 - right) + (pixels[index + width + 1] ?? 0) * right;

  return above * (1 - down) + below * down;
}

export function warpPatch(patch: TrackedPatch, pose: Pose): GrayPatch {
  const { source, center, template } = patch;
  const { width, height } = template;
  const back = invertPose({ ...pose, x: 0, y: 0 });
  const pixels = new Uint8Array(width * height);

  for (let index = 0; index < pixels.length; index += 1) {
    const x = (index % width) - width / 2;
    const y = Math.floor(index / width) - height / 2;

    pixels[index] = Math.round(
      sample(
        source,
        center.x - source.left + back.cosine * x - back.sine * y,
        center.y - source.top + back.sine * x + back.cosine * y,
      ),
    );
  }

  return { width, height, pixels };
}
