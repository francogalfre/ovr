import { OUTLINE_WIDTH_IN_PIXELS } from "@/overlay/limits";
import type { Drawing } from "@ovr/contracts/overlay/drawing";
import type { DrawingPalette, DrawingSurface } from "@/overlay/schema";

export function selectDrawingColor(drawing: Drawing, palette: DrawingPalette): string {
  return drawing.style === "error" ? palette.error : palette.signal;
}

export function strokePathWithOutline(
  surface: DrawingSurface,
  palette: DrawingPalette,
  color: string,
  strokeWidthInPixels: number,
): void {
  surface.lineCap = "round";
  surface.lineJoin = "round";
  surface.strokeStyle = palette.umbra;
  surface.lineWidth = strokeWidthInPixels + 2 * OUTLINE_WIDTH_IN_PIXELS;
  surface.stroke();
  surface.strokeStyle = color;
  surface.lineWidth = strokeWidthInPixels;
  surface.stroke();
}
