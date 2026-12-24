import {
  LUMINANCE_BLUE_WEIGHT,
  LUMINANCE_GREEN_WEIGHT,
  LUMINANCE_RED_WEIGHT,
} from "@ovr/vision/tracking/limits";
import type { GrayFrame } from "@ovr/vision/tracking/schema";

export function grayFrameFromRgba(
  width: number,
  height: number,
  rgba: Uint8ClampedArray,
): GrayFrame {
  const pixels = new Uint8Array(width * height);

  for (let index = 0; index < pixels.length; index += 1) {
    const red = rgba[index * 4] ?? 0;
    const green = rgba[index * 4 + 1] ?? 0;
    const blue = rgba[index * 4 + 2] ?? 0;

    pixels[index] = Math.round(
      red * LUMINANCE_RED_WEIGHT + green * LUMINANCE_GREEN_WEIGHT + blue * LUMINANCE_BLUE_WEIGHT,
    );
  }

  return { width, height, pixels };
}

export function grayFrameFromImageData(imageData: ImageData): GrayFrame {
  return grayFrameFromRgba(imageData.width, imageData.height, imageData.data);
}
