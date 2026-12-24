import type { Drawing } from "@ovr/contracts/overlay/drawing";

export function isAnchor(drawing: Drawing): boolean {
  return drawing.kind === "box" && drawing.isAnchorOnly === true;
}
