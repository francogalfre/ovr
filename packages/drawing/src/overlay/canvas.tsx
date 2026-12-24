import { useEffect, useRef } from "react";
import type { ReactElement } from "react";

import { startDrawingCanvasLoop } from "@ovr/drawing/overlay/loop";
import type { DrawingCanvasProps } from "@ovr/drawing/overlay/contract";
import { readDrawingPalette } from "@ovr/drawing/overlay/theme";

export function DrawingCanvas(props: DrawingCanvasProps): ReactElement {
  const canvasElement = useRef<HTMLCanvasElement>(null);

  useEffect(
    function animateDrawingCanvas() {
      const canvas = canvasElement.current;
      const videoElement = props.videoElement.current;

      if (canvas === null || videoElement === null) {
        return;
      }

      const palette = readDrawingPalette(canvas, getComputedStyle);
      const reducedMotionQuery = window.matchMedia("(prefers-reduced-motion: reduce)");

      return startDrawingCanvasLoop({
        canvas,
        videoElement,
        drawingStore: props.drawingStore,
        isMirrored: props.isMirrored,
        palette,
        createPath: (data) => new Path2D(data),
        reducedMotionQuery,
      });
    },
    [props.drawingStore, props.isMirrored, props.videoElement],
  );

  return (
    <canvas
      ref={canvasElement}
      aria-hidden="true"
      className="pointer-events-none absolute inset-0 size-full"
    />
  );
}
