import { GLOW_BLUR_IN_PIXELS, OUTLINE_WIDTH_IN_PIXELS } from "@/overlay/limits";
import type { Drawing } from "@ovr/contracts/overlay/drawing";
import type { DrawingPalette, DrawingSurface } from "@/overlay/schema";

export type DrawingStrokeRequest = {
  surface: DrawingSurface;
  palette: DrawingPalette;
  color: string;
  strokeWidthInPixels: number;
  pathLengthInPixels: number;
  progress: number;
};

export function selectDrawingColor(drawing: Drawing, palette: DrawingPalette): string {
  return drawing.style === "error" ? palette.error : palette.signal;
}

function applyDrawingDash(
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

  surface.strokeStyle = request.palette.umbra;
  surface.lineWidth = request.strokeWidthInPixels + 2 * OUTLINE_WIDTH_IN_PIXELS;
  surface.stroke();

  surface.strokeStyle = request.color;
  surface.lineWidth = request.strokeWidthInPixels;
  surface.shadowColor = request.color;
  surface.shadowBlur = GLOW_BLUR_IN_PIXELS;
  surface.stroke();

  surface.shadowBlur = 0;
  surface.setLineDash([]);
  surface.lineDashOffset = 0;
}
