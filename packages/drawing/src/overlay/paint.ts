import type { Drawing } from "@ovr/contracts/overlay/drawing";

import { OUTLINE_WIDTH_IN_PIXELS } from "@ovr/drawing/overlay/limits";
import type { DrawingPalette, DrawingSurface } from "@ovr/drawing/overlay/schema";

export type DrawingStrokeRequest = {
  surface: DrawingSurface;
  palette: DrawingPalette;
  color: string;
  strokeWidthInPixels: number;
  pathLengthInPixels: number;
  progress: number;
};

export function selectDrawingColor(drawing: Drawing, palette: DrawingPalette): string {
  return drawing.style === "error" ? palette.red : palette[drawing.color ?? "white"];
}

export function applyDrawingDash(
  surface: DrawingSurface,
  pathLengthInPixels: number,
  progress: number,
): void {
  if (progress >= 1 || pathLengthInPixels <= 0) {
    surface.setLineDash([]);
    surface.lineDashOffset = 0;
    return;
  }

  surface.setLineDash([pathLengthInPixels, pathLengthInPixels]);
  surface.lineDashOffset = pathLengthInPixels * (1 - progress);
}

export function strokePathWithOutline(request: DrawingStrokeRequest): void {
  const surface = request.surface;

  surface.lineCap = "round";
  surface.lineJoin = "round";
  applyDrawingDash(surface, request.pathLengthInPixels, request.progress);

  surface.strokeStyle = request.palette.outline;
  surface.lineWidth = request.strokeWidthInPixels + 2 * OUTLINE_WIDTH_IN_PIXELS;
  surface.stroke();

  surface.strokeStyle = request.color;
  surface.lineWidth = request.strokeWidthInPixels;
  surface.stroke();

  surface.setLineDash([]);
  surface.lineDashOffset = 0;
}
