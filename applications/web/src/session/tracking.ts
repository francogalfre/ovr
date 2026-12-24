import { useEffect } from "react";

import {
  correctBrowserOutline,
  isBrowserCorrectionAvailable,
  stopBrowserOutlines,
} from "@/contour/browser";
import { createCorrectionCapture } from "@/contour/capture";
import { createOutlineCorrection } from "@/contour/controller";
import { createBrowserRelocation } from "@/session/relocation";
import type { MarkTrackingRequest } from "@/session/schema";
import { drawingStore } from "@/overlay/store";
import { scheduleRepeatingTask } from "@/tracking/timer";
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

      const stopTracking = startVideoTracking({
        drawingStore,
        videoElement,
        requestPoint: createBrowserRelocation({ provider, apiKey }, videoElement),
      });
      const correction = createOutlineCorrection({
        drawingStore,
        correct: correctBrowserOutline,
        isCorrectionAvailable: isBrowserCorrectionAvailable,
        ...createCorrectionCapture(videoElement),
        schedule: scheduleRepeatingTask,
        nowInMilliseconds: () => performance.now(),
      });

      return function stopFollowingMarks(): void {
        correction.stop();
        stopTracking();
      };
    },
    [isSessionActive, cameraTrack, provider, apiKey, videoElementRef],
  );
}
