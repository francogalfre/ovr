import { useEffect } from "react";

import { stopBrowserOutlines } from "@/contour/browser";
import { createBrowserRelocation } from "@/session/relocation";
import type { MarkTrackingRequest } from "@/session/schema";
import { drawingStore } from "@/overlay/store";
import { startVideoTracking } from "@/tracking/video";

export function useMarkTracking(request: MarkTrackingRequest): void {
  const { isSessionActive, cameraTrack, videoElementRef } = request;
  const { provider, apiKey } = request.settings;

  useEffect(
    function endOutlineWorkerWithConversation() {
      if (isSessionActive) {
        return stopBrowserOutlines;
      }
    },
    [isSessionActive],
  );

  useEffect(
    function followMarksWhileCameraIsLive() {
      const videoElement = videoElementRef.current;

      if (!isSessionActive || cameraTrack === null || videoElement === null) {
        return;
      }

      return startVideoTracking({
        drawingStore,
        videoElement,
        requestPoint: createBrowserRelocation({ provider, apiKey }, videoElement),
      });
    },
    [isSessionActive, cameraTrack, provider, apiKey, videoElementRef],
  );
}
