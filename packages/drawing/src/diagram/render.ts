import type { Diagram } from "@ovr/contracts/diagram/schema";
import type { DiagramDrawing } from "@ovr/contracts/overlay/drawing";

import { selectDetailFont, selectLabelFont } from "@ovr/drawing/diagram/font";
import { layoutDiagramOnScreen } from "@ovr/drawing/diagram/screen";
import { paintCaption, paintLink, paintNode } from "@ovr/drawing/diagram/paint";
import type { DiagramLayout, TextMeasure } from "@ovr/drawing/diagram/schema";
import { computeLinkProgress, computeNodeProgress } from "@ovr/drawing/diagram/timing";
import type { DrawingRenderContext, DrawingSurface } from "@ovr/drawing/overlay/schema";

const LAYOUTS = new WeakMap<Diagram, { key: string; layout: DiagramLayout }>();

function createMeasure(surface: DrawingSurface): TextMeasure {
  return (text, font) => {
    surface.font = font;

    return surface.measureText(text).width;
  };
}

function findLayout(diagram: Diagram, context: DrawingRenderContext): DiagramLayout {
  const { width, height } = context.projection.canvasSize;
  const key = `${width}x${height}`;
  const cached = LAYOUTS.get(diagram);

  if (cached?.key === key) {
    return cached.layout;
  }

  const layout = layoutDiagramOnScreen(diagram, {
    screenSize: context.projection.canvasSize,
    measure: createMeasure(context.surface),
  });

  LAYOUTS.set(diagram, { key, layout });

  return layout;
}

export function renderDiagram(
  drawing: DiagramDrawing,
  elapsedInMilliseconds: number,
  context: DrawingRenderContext,
): void {
  const { style, title, nodes, links } = findLayout(drawing.diagram, context);
  const linkProgress = computeLinkProgress(elapsedInMilliseconds);

  context.surface.save();

  if (title !== null) {
    const opacity = computeNodeProgress(elapsedInMilliseconds, 0, nodes.length);

    paintCaption(title, selectLabelFont(style.labelSizeInPixels), opacity, context);
  }

  for (const node of nodes) {
    const opacity = computeNodeProgress(elapsedInMilliseconds, node.order, nodes.length);

    paintNode(node, style, opacity, context);
  }

  for (const link of links) {
    paintLink(link, linkProgress, context);
  }

  for (const { caption } of links) {
    if (caption !== null) {
      paintCaption(caption, selectDetailFont(style.detailSizeInPixels), linkProgress, context);
    }
  }

  context.surface.restore();
}
