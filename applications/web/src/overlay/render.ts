import { computeFigureDrawingAnchor, renderFigureDrawing } from "@/overlay/kinds/figures";
import { renderArrow } from "@/overlay/kinds/arrow";
import { renderBox } from "@/overlay/kinds/box";
import { renderLabel } from "@/overlay/kinds/label";
import { renderRing } from "@/overlay/kinds/ring";
import { computeDrawingAppearance } from "@/overlay/motion";
import { projectPoint } from "@/overlay/project";
import type { PixelPoint } from "@ovr/contracts/overlay/schema";
import type { Drawing, DrawingEntry } from "@ovr/contracts/overlay/drawing";
import type { DrawingRenderContext, DrawingRenderRequest } from "@/overlay/schema";

function computeDrawingAnchor(drawing: Drawing, request: DrawingRenderRequest): PixelPoint {
  if (drawing.kind === "ring") {
    return projectPoint(drawing.center, request.projection);
  }

  if (drawing.kind === "arrow") {
    const from = projectPoint(drawing.from, request.projection);
    const to = projectPoint(drawing.to, request.projection);

    return {
      x: (from.x + to.x) / 2,
      y: (from.y + to.y) / 2,
    };
  }

  if (drawing.kind === "box") {
    return projectPoint(
      {
        x: drawing.box.x + drawing.box.width / 2,
        y: drawing.box.y + drawing.box.height / 2,
      },
      request.projection,
    );
  }

  if (drawing.kind === "figure") {
    return computeFigureDrawingAnchor(drawing, request.projection);
  }

  return projectPoint(drawing.point, request.projection);
}

function renderDrawingByKind(drawing: Drawing, context: DrawingRenderContext): void {
  switch (drawing.kind) {
    case "ring":
      renderRing(drawing, context);
      return;
    case "arrow":
      renderArrow(drawing, context);
      return;
    case "box":
      renderBox(drawing, context);
      return;
    case "figure":
      renderFigureDrawing(drawing, context);
      return;
    case "label":
      renderLabel(drawing, context);
      return;
  }
}

export function renderDrawing(entry: DrawingEntry, request: DrawingRenderRequest): void {
  if (!entry.isVisible) {
    return;
  }

  const appearance = computeDrawingAppearance(
    entry,
    request.nowInMilliseconds,
    request.prefersReducedMotion,
  );

  if (appearance.opacity <= 0) {
    return;
  }

  const anchor = computeDrawingAnchor(entry.drawing, request);
  const context: DrawingRenderContext = {
    surface: request.surface,
    projection: request.projection,
    palette: request.palette,
    progress: appearance.progress,
    nowInMilliseconds: request.nowInMilliseconds,
    prefersReducedMotion: request.prefersReducedMotion,
  };

  request.surface.save();
  request.surface.globalAlpha = appearance.opacity;
  request.surface.translate(anchor.x, anchor.y);
  request.surface.scale(appearance.scale, appearance.scale);
  request.surface.translate(-anchor.x, -anchor.y);
  renderDrawingByKind(entry.drawing, context);
  request.surface.restore();
}

export function renderDrawingEntries(
  entries: readonly DrawingEntry[],
  request: DrawingRenderRequest,
): void {
  for (const entry of entries) {
    renderDrawing(entry, request);
  }
}
