import type { DrawingEntry } from "@ovr/contracts/overlay/drawing";

import type { DrawingCanvasLoop, DrawingCanvasLoopRequest } from "@ovr/drawing/overlay/contract";
import { drawDrawingScene } from "@ovr/drawing/overlay/scene";
import { computeNextDrawingWork } from "@ovr/drawing/overlay/work";

function clearAnimationFrame(loop: DrawingCanvasLoop): void {
  if (loop.animationFrameId === null) {
    return;
  }

  cancelAnimationFrame(loop.animationFrameId);
  loop.animationFrameId = null;
}

function clearExpirationTimeout(loop: DrawingCanvasLoop): void {
  if (loop.expirationTimeoutId === null) {
    return;
  }

  clearTimeout(loop.expirationTimeoutId);
  loop.expirationTimeoutId = null;
}

function drawLoopScene(
  loop: DrawingCanvasLoop,
  entries: readonly DrawingEntry[],
  nowInMilliseconds: number,
  prefersReducedMotion: boolean,
): void {
  drawDrawingScene({
    canvas: loop.canvas,
    videoElement: loop.videoElement,
    entries,
    isMirrored: loop.isMirrored,
    devicePixelRatio: window.devicePixelRatio,
    nowInMilliseconds,
    prefersReducedMotion,
    palette: loop.palette,
    createPath: loop.createPath,
    aimsById: loop.aimsById,
  });
}

function drawAndSchedule(loop: DrawingCanvasLoop): void {
  if (loop.isStopped) {
    return;
  }

  clearExpirationTimeout(loop);
  loop.isDrawing = true;

  const nowInMilliseconds = performance.now();

  loop.drawingStore.removeExpiredDrawings(nowInMilliseconds);

  const entries = loop.drawingStore.getDrawings();
  const prefersReducedMotion = loop.reducedMotionQuery.matches;

  drawLoopScene(loop, entries, nowInMilliseconds, prefersReducedMotion);

  loop.isDrawing = false;

  const work = computeNextDrawingWork(entries, nowInMilliseconds, prefersReducedMotion);

  if (work.shouldAnimate) {
    loop.animationFrameId = requestAnimationFrame(() => runFrame(loop));
    return;
  }

  if (work.nextTimeoutInMilliseconds !== null) {
    loop.expirationTimeoutId = window.setTimeout(
      () => handleExpiration(loop),
      Math.max(1, work.nextTimeoutInMilliseconds),
    );
  }
}

function runFrame(loop: DrawingCanvasLoop): void {
  loop.animationFrameId = null;
  drawAndSchedule(loop);
}

function handleExpiration(loop: DrawingCanvasLoop): void {
  loop.expirationTimeoutId = null;
  drawAndSchedule(loop);
}

function requestDraw(loop: DrawingCanvasLoop): void {
  if (loop.isStopped || loop.isDrawing) {
    return;
  }

  if (loop.animationFrameId === null) {
    loop.animationFrameId = requestAnimationFrame(() => runFrame(loop));
  }
}

export function startDrawingCanvasLoop(request: DrawingCanvasLoopRequest): () => void {
  const loop: DrawingCanvasLoop = {
    canvas: request.canvas,
    videoElement: request.videoElement,
    drawingStore: request.drawingStore,
    isMirrored: request.isMirrored,
    palette: request.palette,
    createPath: request.createPath,
    reducedMotionQuery: request.reducedMotionQuery,
    aimsById: new Map(),
    animationFrameId: null,
    expirationTimeoutId: null,
    isStopped: false,
    isDrawing: false,
  };
  const resizeObserver = new ResizeObserver(() => requestDraw(loop));
  const unsubscribe = request.drawingStore.subscribe(() => requestDraw(loop));
  const handleInput = (): void => requestDraw(loop);

  resizeObserver.observe(request.canvas);
  request.videoElement.addEventListener("loadedmetadata", handleInput);
  request.videoElement.addEventListener("emptied", handleInput);
  window.addEventListener("resize", handleInput);
  request.reducedMotionQuery.addEventListener("change", handleInput);
  requestDraw(loop);

  return function stopDrawingCanvasLoop(): void {
    loop.isStopped = true;
    clearAnimationFrame(loop);
    clearExpirationTimeout(loop);
    resizeObserver.disconnect();
    unsubscribe();
    request.videoElement.removeEventListener("loadedmetadata", handleInput);
    request.videoElement.removeEventListener("emptied", handleInput);
    window.removeEventListener("resize", handleInput);
    request.reducedMotionQuery.removeEventListener("change", handleInput);
  };
}
