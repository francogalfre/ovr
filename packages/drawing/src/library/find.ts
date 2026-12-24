import type { RequestedDrawing, SketchStroke } from "@ovr/contracts/sketch/schema";

import type { PictureLibrary } from "@ovr/drawing/library/schema";

const EMOJI_STYLE_PATTERN = /\uFE0F|[\u{1F3FB}-\u{1F3FF}]/gu;

export function findPicture(drawing: RequestedDrawing, library: PictureLibrary): SketchStroke[] {
  const { emoji, color } = drawing;
  const plainEmoji = (emoji ?? "").replaceAll(EMOJI_STYLE_PATTERN, "").trim();
  const picture = Object.hasOwn(library, plainEmoji) ? library[plainEmoji] : undefined;

  if (picture === undefined) {
    return [];
  }

  return [
    ...picture.lines.map((path) => ({ path, color })),
    ...picture.fills.map((path) => ({ path, color, isFilled: true })),
  ];
}
