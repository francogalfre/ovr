import type { ReferenceFrame } from "@ovr/contracts/overlay/drawing";

const MINIMUM_MEAN_LUMINANCE = 24;

const MINIMUM_LUMINANCE_DEVIATION = 4;

export function describeUnreadableFrame({ pixels }: ReferenceFrame): string | null {
  const mean = pixels.reduce((total, pixel) => total + pixel, 0) / pixels.length;
  const variance = pixels.reduce((total, pixel) => total + (pixel - mean) ** 2, 0) / pixels.length;

  if (!(mean >= MINIMUM_MEAN_LUMINANCE)) {
    return "the picture is too dark";
  }

  return Math.sqrt(variance) < MINIMUM_LUMINANCE_DEVIATION ? "the picture is blank" : null;
}
