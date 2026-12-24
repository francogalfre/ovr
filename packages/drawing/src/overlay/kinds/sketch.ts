import { SKETCH_VIEW_BOX_SIZE } from "@ovr/contracts/sketch/schema";
import type { SketchFigure } from "@ovr/contracts/overlay/figures";

import { selectFigureColor } from "@ovr/drawing/overlay/figures/style";
import { renderLabelText } from "@ovr/drawing/overlay/kinds/label";
import {
  LABEL_HEIGHT_IN_PIXELS,
  FIGURE_STROKE_IN_PIXELS,
  OUTLINE_WIDTH_IN_PIXELS,
  SKETCH_DASH_LENGTH_IN_VIEW_UNITS,
  SKETCH_LABEL_GAP_IN_PIXELS,
} from "@ovr/drawing/overlay/limits";
import { applyDrawingDash } from "@ovr/drawing/overlay/paint";
import { projectPoint, projectRadius } from "@ovr/drawing/overlay/project";
import type { DrawingRenderContext, DrawingSurface, SketchBox } from "@ovr/drawing/overlay/schema";

const CLIP_MARGIN_IN_VIEW_UNITS = 5;

function clipToViewBox(surface: DrawingSurface): void {
  const sideInViewUnits = SKETCH_VIEW_BOX_SIZE + 2 * CLIP_MARGIN_IN_VIEW_UNITS;

  surface.beginPath();
  surface.rect(
    -CLIP_MARGIN_IN_VIEW_UNITS,
    -CLIP_MARGIN_IN_VIEW_UNITS,
    sideInViewUnits,
    sideInViewUnits,
  );
  surface.clip();
}

function strokePicture(figure: SketchFigure, box: SketchBox, context: DrawingRenderContext): void {
  const surface = context.surface;
  const scale = box.sideInPixels / SKETCH_VIEW_BOX_SIZE;
  const strokes = figure.strokes.map((stroke) => ({
    path: context.createPath(stroke.path),
    color: selectFigureColor(stroke.color, context.palette),
    isFilled: stroke.isFilled === true,
  }));

  surface.save();
  surface.translate(box.center.x - box.sideInPixels / 2, box.center.y - box.sideInPixels / 2);
  surface.scale(scale, scale);
  clipToViewBox(surface);
  surface.lineCap = "round";
  surface.lineJoin = "round";
  applyDrawingDash(surface, SKETCH_DASH_LENGTH_IN_VIEW_UNITS, context.progress);

  surface.strokeStyle = context.palette.outline;
  surface.lineWidth = (FIGURE_STROKE_IN_PIXELS + 2 * OUTLINE_WIDTH_IN_PIXELS) / scale;

  for (const stroke of strokes) {
    surface.stroke(stroke.path);
  }

  surface.lineWidth = FIGURE_STROKE_IN_PIXELS / scale;

  for (const stroke of strokes) {
    surface.strokeStyle = stroke.color;
    surface.stroke(stroke.path);

    if (stroke.isFilled && context.progress >= 1) {
      surface.fillStyle = stroke.color;
      surface.fill(stroke.path);
    }
  }

  surface.restore();
}

export function renderSketch(figure: SketchFigure, context: DrawingRenderContext): void {
  const box = {
    center: projectPoint(figure.center, context.projection),
    sideInPixels: projectRadius(figure.size, context.projection),
  };

  if (box.sideInPixels <= 0) {
    return;
  }

  strokePicture(figure, box, context);

  if (figure.label === undefined) {
    return;
  }

  const labelCenter = {
    x: box.center.x,
    y:
      box.center.y + box.sideInPixels / 2 + SKETCH_LABEL_GAP_IN_PIXELS + LABEL_HEIGHT_IN_PIXELS / 2,
  };

  renderLabelText(labelCenter, figure.label, context.palette.white, context);
}
