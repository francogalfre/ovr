import type { PixelPoint } from "@ovr/contracts/overlay/schema";
import type { DiagramDrawing, Drawing, DrawingEntry } from "@ovr/contracts/overlay/drawing";

import { renderDiagram } from "@ovr/drawing/diagram/render";
import {
  computeFigureDrawingAnchor,
  renderFigureDrawing,
} from "@ovr/drawing/overlay/kinds/figures";
import { renderArrow } from "@ovr/drawing/overlay/kinds/arrow";
import { renderBox } from "@ovr/drawing/overlay/kinds/box";
import { renderLabel } from "@ovr/drawing/overlay/kinds/label";
import { renderOutline } from "@ovr/drawing/overlay/kinds/outline";
import { renderRing } from "@ovr/drawing/overlay/kinds/ring";
import { computeDrawingAppearance } from "@ovr/drawing/overlay/motion";
import { morphBox, morphOutline } from "@ovr/drawing/overlay/morph";
import { computeBoundsCenter } from "@ovr/drawing/overlay/polygon";
import { projectPoint } from "@ovr/drawing/overlay/project";
import { readShownTurn } from "@ovr/drawing/overlay/swing";
import type { DrawingRenderContext, DrawingRenderRequest } from "@ovr/drawing/overlay/schema";

function computeDrawingAnchor(
  drawing: Exclude<Drawing, { kind: "diagram" }>,
  request: DrawingRenderRequest,
): PixelPoint {
  if (drawing.kind === "ring") {
    return projectPoint(drawing.center, request.projection);
  }

  if (drawing.kind === "arrow") {
    const to = projectPoint(drawing.to, request.projection);
    const from = drawing.from === undefined ? to : projectPoint(drawing.from, request.projection);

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

  if (drawing.kind === "outline") {
    return projectPoint(computeBoundsCenter(drawing.points), request.projection);
  }

  if (drawing.kind === "figure") {
    return computeFigureDrawingAnchor(drawing, request.projection);
  }

  return projectPoint(drawing.point, request.projection);
}

function renderDrawingByKind(
  drawing: Exclude<Drawing, { kind: "diagram" }>,
  context: DrawingRenderContext,
): void {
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
    case "outline":
      renderOutline(drawing, context);
      return;
    case "figure":
      renderFigureDrawing(drawing, context);
      return;
    case "label":
      renderLabel(drawing, context);
      return;
  }
}

function renderDiagramEntry(
  entry: DrawingEntry,
  drawing: DiagramDrawing,
  request: DrawingRenderRequest,
): void {
  const elapsedInMilliseconds = request.prefersReducedMotion
    ? Number.POSITIVE_INFINITY
    : request.nowInMilliseconds - entry.createdAtInMilliseconds;

  renderDiagram(drawing, elapsedInMilliseconds, {
    surface: request.surface,
    projection: request.projection,
    palette: request.palette,
    progress: 1,
    createPath: request.createPath,
  });
}

function animateDrawing(
  entry: DrawingEntry,
  drawing: Exclude<Drawing, { kind: "diagram" }>,
  { nowInMilliseconds, prefersReducedMotion }: DrawingRenderRequest,
): Exclude<Drawing, { kind: "diagram" }> {
  if (drawing.kind === "outline" && entry.morph !== undefined) {
    return morphOutline(drawing, entry.morph, nowInMilliseconds, prefersReducedMotion);
  }

  if (drawing.kind !== "box") {
    return drawing;
  }

  const box =
    entry.morph === undefined
      ? drawing
      : morphBox(drawing, entry.morph, nowInMilliseconds, prefersReducedMotion);

  if (box.turn === undefined) {
    return box;
  }

  const turn = readShownTurn(entry, box.turn, nowInMilliseconds, prefersReducedMotion);

  return { ...box, turn };
}

export function renderDrawing(entry: DrawingEntry, request: DrawingRenderRequest): void {
  const sourceDrawing = entry.drawing;

  if (sourceDrawing.kind === "diagram") {
    renderDiagramEntry(entry, sourceDrawing, request);
    return;
  }

  const drawing = animateDrawing(entry, sourceDrawing, request);
  const appearance = computeDrawingAppearance(
    entry,
    request.nowInMilliseconds,
    request.prefersReducedMotion,
  );

  if (appearance.opacity <= 0) {
    return;
  }

  const anchor = computeDrawingAnchor(drawing, request);
  const context: DrawingRenderContext = {
    surface: request.surface,
    projection: request.projection,
    palette: request.palette,
    progress: appearance.progress,
    createPath: request.createPath,
    ...(request.pointing && { pointing: request.pointing }),
  };

  request.surface.save();
  request.surface.globalAlpha = appearance.opacity;
  request.surface.translate(anchor.x, anchor.y);
  request.surface.scale(appearance.scale, appearance.scale);
  request.surface.translate(-anchor.x, -anchor.y);
  renderDrawingByKind(drawing, context);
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
