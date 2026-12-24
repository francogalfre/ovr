import {
  LINK_DRAW_IN_MILLISECONDS,
  LINK_START_IN_MILLISECONDS,
  NODE_DRAW_IN_MILLISECONDS,
  NODE_STAGGER_SPAN_IN_MILLISECONDS,
} from "@ovr/drawing/diagram/limits";

function clampRatio(ratio: number): number {
  return Math.min(Math.max(ratio, 0), 1);
}

export function computeNodeProgress(
  elapsedInMilliseconds: number,
  order: number,
  nodeCount: number,
): number {
  const delay = (NODE_STAGGER_SPAN_IN_MILLISECONDS * order) / Math.max(nodeCount - 1, 1);

  return clampRatio((elapsedInMilliseconds - delay) / NODE_DRAW_IN_MILLISECONDS);
}

export function computeLinkProgress(elapsedInMilliseconds: number): number {
  return clampRatio(
    (elapsedInMilliseconds - LINK_START_IN_MILLISECONDS) / LINK_DRAW_IN_MILLISECONDS,
  );
}
