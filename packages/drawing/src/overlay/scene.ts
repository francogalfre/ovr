import type { PixelSize } from "@ovr/contracts/overlay/schema";

import type { DrawingSceneRequest } from "@ovr/drawing/overlay/contract";
import { createPointing, forgetAims } from "@ovr/drawing/overlay/pointing";
import { selectFrameSize } from "@ovr/drawing/overlay/project";
import { renderDrawingEntries } from "@ovr/drawing/overlay/render";
import type { DrawingRenderRequest, ProjectionRequest } from "@ovr/drawing/overlay/schema";
import { resizeCanvasSurface } from "@ovr/drawing/overlay/surface";

function buildProjection(request: DrawingSceneRequest, displaySize: PixelSize): ProjectionRequest {
  const videoSize = {
    width: request.videoElement.videoWidth,
    height: request.videoElement.videoHeight,
  };

  return {
    videoSize: selectFrameSize(videoSize, displaySize),
    canvasSize: displaySize,
    isMirrored: request.isMirrored,
  };
}

export function drawDrawingScene(request: DrawingSceneRequest): void {
  const canvas = request.canvas;
  const context = canvas.getContext("2d");

  if (context === null) {
    throw new Error("Canvas 2D context unavailable");
  }

  const displaySize = { width: canvas.clientWidth, height: canvas.clientHeight };

  if (displaySize.width === 0 || displaySize.height === 0) {
    return;
  }

  resizeCanvasSurface(canvas, displaySize, request.devicePixelRatio);
  context.setTransform(request.devicePixelRatio, 0, 0, request.devicePixelRatio, 0, 0);
  context.clearRect(0, 0, displaySize.width, displaySize.height);

  const renderRequest: DrawingRenderRequest = {
    surface: context,
    projection: buildProjection(request, displaySize),
    palette: request.palette,
    createPath: request.createPath,
    nowInMilliseconds: request.nowInMilliseconds,
    prefersReducedMotion: request.prefersReducedMotion,
    pointing: createPointing(request.entries, request.aimsById),
  };

  forgetAims(request.entries, request.aimsById);

  renderDrawingEntries(request.entries, renderRequest);
}
