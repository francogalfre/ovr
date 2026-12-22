import type { RequestedDrawing, SketchStroke } from "@ovr/contracts/sketch/schema";

import type { PictureLibrary } from "@/library/schema";

const EMOJI_STYLE_PATTERN = /\uFE0F|[\u{1F3FB}-\u{1F3FF}]/gu;

export function findPicture(drawing: RequestedDrawing, library: PictureLibrary): SketchStroke[] {
  const { emoji, color } = drawing;
  const picture =
    emoji === undefined ? undefined : library[emoji.replaceAll(EMOJI_STYLE_PATTERN, "").trim()];

  if (picture === undefined) {
    return [];
  }

  return [
    ...picture.lines.map((path) => ({ path, color })),
    ...picture.fills.map((path) => ({ path, color, isFilled: true })),
  ];
}
