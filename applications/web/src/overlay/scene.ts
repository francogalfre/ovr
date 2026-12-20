import type { DrawingSceneRequest } from "@/overlay/contract";
import { renderDrawingEntries } from "@/overlay/render";
import type { DrawingRenderRequest, ProjectionRequest } from "@/overlay/schema";
import { resizeCanvasSurface } from "@/overlay/surface";

function buildProjection(request: DrawingSceneRequest): ProjectionRequest {
  return {
    videoSize: {
      width: request.videoElement.videoWidth,
      height: request.videoElement.videoHeight,
    },
    canvasSize: {
      width: request.canvas.clientWidth,
      height: request.canvas.clientHeight,
    },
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

  const videoElement = request.videoElement;

  if (videoElement.videoWidth === 0 || videoElement.videoHeight === 0) {
    return;
  }

  const renderRequest: DrawingRenderRequest = {
    surface: context,
    projection: buildProjection(request),
    palette: request.palette,
    nowInMilliseconds: request.nowInMilliseconds,
    prefersReducedMotion: request.prefersReducedMotion,
  };

  renderDrawingEntries(request.entries, renderRequest);
}
