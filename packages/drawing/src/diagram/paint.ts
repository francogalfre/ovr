import { selectDetailFont, selectLabelFont } from "@ovr/drawing/diagram/font";
import {
  BOX_BORDER_IN_PIXELS,
  BOX_CORNER_RADIUS_IN_PIXELS,
  BOX_PADDING_VERTICAL_IN_PIXELS,
  DETAIL_OPACITY,
  LINE_HEIGHT_RATIO,
  LINK_STROKE_IN_PIXELS,
} from "@ovr/drawing/diagram/limits";
import type { Caption, DiagramStyle, PlacedLink, PlacedNode } from "@ovr/drawing/diagram/schema";
import { strokePathWithOutline } from "@ovr/drawing/overlay/paint";
import type { DrawingRenderContext, PixelBox } from "@ovr/drawing/overlay/schema";

function paintBackdrop(box: PixelBox, radius: number, context: DrawingRenderContext): void {
  const surface = context.surface;

  surface.beginPath();
  surface.roundRect(box.x, box.y, box.width, box.height, radius);
  surface.fillStyle = context.palette.backdrop;
  surface.fill();
}

function paintLines(
  lines: readonly string[],
  center: number,
  top: number,
  lineHeight: number,
  context: DrawingRenderContext,
): number {
  for (const [index, line] of lines.entries()) {
    context.surface.fillText(line, center, top + lineHeight * (index + 0.5));
  }

  return top + lineHeight * lines.length;
}

function prepareText(font: string, context: DrawingRenderContext): void {
  context.surface.font = font;
  context.surface.textAlign = "center";
  context.surface.textBaseline = "middle";
  context.surface.fillStyle = context.palette.white;
}

export function paintNode(
  node: PlacedNode,
  style: DiagramStyle,
  opacity: number,
  context: DrawingRenderContext,
): void {
  const { box } = node;
  const surface = context.surface;
  const center = box.x + box.width / 2;

  surface.globalAlpha = opacity;
  paintBackdrop(box, BOX_CORNER_RADIUS_IN_PIXELS, context);
  surface.strokeStyle = context.palette.white;
  surface.lineWidth = BOX_BORDER_IN_PIXELS;
  surface.stroke();

  prepareText(selectLabelFont(style.labelSizeInPixels), context);

  const detailTop = paintLines(
    node.labelLines,
    center,
    box.y + BOX_PADDING_VERTICAL_IN_PIXELS,
    style.labelSizeInPixels * LINE_HEIGHT_RATIO,
    context,
  );

  prepareText(selectDetailFont(style.detailSizeInPixels), context);
  surface.globalAlpha = opacity * DETAIL_OPACITY;
  paintLines(
    node.detailLines,
    center,
    detailTop,
    style.detailSizeInPixels * LINE_HEIGHT_RATIO,
    context,
  );
}

function measureCurve(link: PlacedLink): number {
  return (
    Math.hypot(link.control.x - link.start.x, link.control.y - link.start.y) +
    Math.hypot(link.base.x - link.control.x, link.base.y - link.control.y)
  );
}

export function paintLink(link: PlacedLink, progress: number, context: DrawingRenderContext): void {
  const surface = context.surface;
  const [tip, left, right] = link.head;
  surface.globalAlpha = progress > 0 ? 1 : 0;
  surface.beginPath();
  surface.moveTo(link.start.x, link.start.y);
  surface.quadraticCurveTo(link.control.x, link.control.y, link.base.x, link.base.y);
  strokePathWithOutline({
    surface,
    palette: context.palette,
    color: context.palette.white,
    strokeWidthInPixels: LINK_STROKE_IN_PIXELS,
    pathLengthInPixels: measureCurve(link),
    progress,
  });

  surface.globalAlpha = progress >= 1 ? 1 : 0;
  surface.beginPath();
  surface.moveTo(tip.x, tip.y);
  surface.lineTo(left.x, left.y);
  surface.lineTo(right.x, right.y);
  surface.closePath();
  surface.fillStyle = context.palette.white;
  surface.fill();
}

export function paintCaption(
  caption: Caption,
  font: string,
  opacity: number,
  context: DrawingRenderContext,
): void {
  const { box } = caption;

  context.surface.globalAlpha = opacity;
  paintBackdrop(box, box.height / 2, context);
  prepareText(font, context);
  context.surface.fillText(caption.text, box.x + box.width / 2, box.y + box.height / 2);
}
