import type { ReferenceFrame } from "@ovr/contracts/overlay/drawing";

const HIGHLIGHT_POSITION = 0.99;

const MINIMUM_HIGHLIGHT_GRAY_LEVEL = 40;

const MINIMUM_GRAY_LEVEL_RANGE = 10;

export function describeUnreadableFrame({ pixels }: ReferenceFrame): string | null {
  const sortedLevels = pixels.toSorted();
  const darkest = sortedLevels.at(0) ?? 0;
  const brightest = sortedLevels.at(-1) ?? 0;
  const highlight = sortedLevels[Math.floor(sortedLevels.length * HIGHLIGHT_POSITION)] ?? 0;

  if (highlight < MINIMUM_HIGHLIGHT_GRAY_LEVEL) {
    return "the picture is too dark";
  }

  return brightest - darkest < MINIMUM_GRAY_LEVEL_RANGE ? "the picture is blank" : null;
}
