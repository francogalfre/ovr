import { useEffect, useRef } from "react";
import type { ReactElement, RefObject } from "react";

import { drawingStore } from "@ovr/drawing/overlay/store";
import { solidStore } from "@ovr/drawing/solid/store";
import { removeSolidDrawings, startSolidSync } from "@ovr/drawing/solid/sync";
import { debugLogs } from "@ovr/copilot/debug/client";

export type SolidLayerProps = {
  videoElementRef: RefObject<HTMLVideoElement | null>;
  isSessionActive: boolean;
  isMirrored: boolean;
};

export function SolidLayer(props: SolidLayerProps): ReactElement {
  const { videoElementRef, isSessionActive, isMirrored } = props;
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(
    function drawSolidsOverCamera() {
      const container = containerRef.current;

      if (container === null) {
        return;
      }

      const reportFailure = (reason: string): void => {
        debugLogs.logger("overlay").warn("object.stage", { reason });
      };
      const sync = startSolidSync({
        drawingStore,
        solidStore,
        readCanvasSize: () => ({ width: container.clientWidth, height: container.clientHeight }),
        readVideoSize: () => ({
          width: videoElementRef.current?.videoWidth ?? 0,
          height: videoElementRef.current?.videoHeight ?? 0,
        }),
        isMirrored,
        createStage: async (onContextLost) => {
          const { solidEngine } = await import("@ovr/drawing/solid/engine");

          return solidEngine.createStage(container, {
            document,
            pixelRatio: window.devicePixelRatio,
            reducedMotion: window.matchMedia("(prefers-reduced-motion: reduce)"),
            onContextLost,
            readTimeInMilliseconds: () => performance.now(),
          });
        },
        reportFailure,
        readTimeInMilliseconds: () => performance.now(),
      });
      const resizeObserver = new ResizeObserver(sync.refresh);

      resizeObserver.observe(container);

      return () => {
        resizeObserver.disconnect();
        sync.stop();
      };
    },
    [videoElementRef, isMirrored],
  );

  useEffect(
    function removeSolidsWhenSessionEnds() {
      if (!isSessionActive) {
        return;
      }

      return () => removeSolidDrawings({ drawingStore, solidStore });
    },
    [isSessionActive],
  );

  return (
    <div ref={containerRef} aria-hidden="true" className="pointer-events-none absolute inset-0" />
  );
}
