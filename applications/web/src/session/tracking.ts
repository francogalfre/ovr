import { useEffect } from "react";

import {
  correctBrowserOutline,
  isBrowserCorrectionAvailable,
  stopBrowserOutlines,
} from "@ovr/vision/contour/browser";
import { createOutlineCorrection } from "@ovr/vision/contour/controller";
import { drawingStore } from "@ovr/drawing/overlay/store";
import { scheduleRepeatingTask } from "@ovr/vision/tracking/timer";
import { startVideoTracking } from "@ovr/vision/tracking/video";

import { createCorrectionCapture } from "@/camera/correction";
import { createBrowserRelocation } from "@/session/relocation";
import type { MarkTrackingRequest } from "@/session/schema";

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
