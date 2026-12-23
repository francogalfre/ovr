import type { MissingReport, OverlayDrawingBatch } from "@/overlay/schema";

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
