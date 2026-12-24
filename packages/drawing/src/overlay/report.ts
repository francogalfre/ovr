import type { MissingReport, OverlayDrawingBatch } from "@ovr/drawing/overlay/schema";

export function reportMissing({ drawings, missing }: OverlayDrawingBatch): MissingReport {
  if (missing.length === 0) {
    return {};
  }

  const names = missing.join(", ");
  const cause = `Not found or without a usable shape in the current frame: ${names}.`;

  if (drawings.length > 0) {
    return { reason: `${cause} Tell the user what is not marked and offer to try again.` };
  }

  return { error: `Nothing was drawn. ${cause} Tell the user and offer to try again.` };
}

export function describeDroppedFigures(count: number): string {
  return `${count} shapes were not drawn: each needs a known kind and its own points. To point at something the camera sees use an arrow item.`;
}
