// Loads the hands only when a mark asks for them, so the first screen does not carry them.
import type { RefObject } from "react";

import { forgetRemovedHands } from "@ovr/drawing/hands/store";
import type { HandsStore } from "@ovr/drawing/hands/store";
import type { HandsSync } from "@ovr/drawing/hands/sync";
import type { DrawingStore } from "@ovr/contracts/overlay/drawing";

import { debugLogs } from "@/debug/client";

export type HandsFollowRequest = {
  container: HTMLDivElement;
  videoElementRef: RefObject<HTMLVideoElement | null>;
  drawingStore: DrawingStore;
  handsStore: HandsStore;
};

export function followHands(request: HandsFollowRequest): () => void {
  let sync: HandsSync | null = null;
  let isLoading = false;
  let isStopped = false;

  const load = (): void => {
    if (isLoading || request.handsStore.listIds().length === 0) {
      return;
    }

    isLoading = true;
    startSync(request)
      .then((started) => {
        sync = started;

        if (isStopped) {
          started.stop();
        }
      })
      .catch((error: Error) => {
        isLoading = false;
        reportFailure(error.message);
      });
  };
  const unsubscribe = request.drawingStore.subscribe(() => {
    forgetRemovedHands(request.drawingStore, request.handsStore);
    load();
  });

  load();

  return () => {
    isStopped = true;
    unsubscribe();
    sync?.stop();
  };
}

function reportFailure(reason: string): void {
  debugLogs.logger("overlay").warn("hands.stage", { reason });
}

function repeatInBrowser(task: () => void, intervalInMilliseconds: number): () => void {
  const timer = setInterval(task, intervalInMilliseconds);

  return () => clearInterval(timer);
}

async function startSync(request: HandsFollowRequest): Promise<HandsSync> {
  const { container, videoElementRef, drawingStore, handsStore } = request;
  const { startHandsSync } = await import("@ovr/drawing/hands/sync");

  return startHandsSync({
    drawingStore,
    handsStore,
    readCanvasSize: () => ({ width: container.clientWidth, height: container.clientHeight }),
    readVideoSize: () => ({
      width: videoElementRef.current?.videoWidth ?? 0,
      height: videoElementRef.current?.videoHeight ?? 0,
    }),
    createStage: async (onContextLost) => {
      const { startHandsStage } = await import("@ovr/drawing/hands/engine");

      return startHandsStage(container, {
        document,
        pixelRatio: window.devicePixelRatio,
        reducedMotion: window.matchMedia("(prefers-reduced-motion: reduce)"),
        onContextLost,
        readTimeInMilliseconds: () => performance.now(),
      });
    },
    reportFailure,
    readTimeInMilliseconds: () => performance.now(),
    startRepeating: repeatInBrowser,
  });
}
