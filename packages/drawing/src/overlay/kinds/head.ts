import {
  ARROW_HEAD_JOIN_IN_PIXELS,
  ARROW_HEAD_LENGTH_IN_PIXELS,
  ARROW_HEAD_LINE_RATIO,
  ARROW_HEAD_MINIMUM_LENGTH_IN_PIXELS,
  ARROW_HEAD_PROGRESS_START,
  ARROW_HEAD_WIDTH_RATIO,
  OUTLINE_WIDTH_IN_PIXELS,
} from "@ovr/drawing/overlay/limits";
import type { HeadRequest } from "@ovr/drawing/overlay/schema";

export function measureHeadLength(lineLengthInPixels: number): number {
  return Math.min(
    Math.max(lineLengthInPixels * ARROW_HEAD_LINE_RATIO, ARROW_HEAD_MINIMUM_LENGTH_IN_PIXELS),
    ARROW_HEAD_LENGTH_IN_PIXELS,
  );
}

function computeHeadProgress(progress: number): number {
  const remaining = (progress - ARROW_HEAD_PROGRESS_START) / (1 - ARROW_HEAD_PROGRESS_START);

  return Math.min(Math.max(remaining, 0), 1);
}

function traceHead({ surface, head, progress }: HeadRequest): void {
  const scale = computeHeadProgress(progress);
  const along = { x: (head.tip.x - head.base.x) * scale, y: (head.tip.y - head.base.y) * scale };
  const across = {
    x: (-along.y * ARROW_HEAD_WIDTH_RATIO) / 2,
    y: (along.x * ARROW_HEAD_WIDTH_RATIO) / 2,
  };
  const base = { x: head.tip.x - along.x, y: head.tip.y - along.y };

  surface.beginPath();
  surface.moveTo(head.tip.x, head.tip.y);
  surface.lineTo(base.x + across.x, base.y + across.y);
  surface.lineTo(base.x - across.x, base.y - across.y);
  surface.closePath();
}

export function drawHead(request: HeadRequest): void {
  const { surface, palette, color } = request;

  if (computeHeadProgress(request.progress) === 0) {
    return;
  }

  traceHead(request);

  surface.lineJoin = "round";
  surface.strokeStyle = palette.outline;
  surface.lineWidth = ARROW_HEAD_JOIN_IN_PIXELS + 2 * OUTLINE_WIDTH_IN_PIXELS;
  surface.stroke();

  surface.strokeStyle = color;
  surface.lineWidth = ARROW_HEAD_JOIN_IN_PIXELS;
  surface.stroke();

  surface.fillStyle = color;
  surface.fill();
}
