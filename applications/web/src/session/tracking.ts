import { useEffect } from "react";
import type { RefObject } from "react";

import { createBrowserRelocation } from "@/session/relocation";
import type { SessionSettings } from "@/session/schema";
import { drawingStore } from "@/overlay/store";
import { startVideoTracking } from "@/tracking/video";

export type MarkTrackingRequest = {
  isSessionActive: boolean;
  cameraTrack: MediaStreamTrack | null;
  settings: SessionSettings;
  videoElementRef: RefObject<HTMLVideoElement | null>;
};

export function useMarkTracking(request: MarkTrackingRequest): void {
  const { isSessionActive, cameraTrack, videoElementRef } = request;
  const { provider, apiKey, language } = request.settings;

  useEffect(
    function followMarksWhileCameraIsLive() {
      const videoElement = videoElementRef.current;

      if (!isSessionActive || cameraTrack === null || videoElement === null) {
        return;
      }

      return startVideoTracking({
        drawingStore,
        videoElement,
        requestPoint: createBrowserRelocation({ provider, apiKey, language }, videoElement),
      });
    },
    [isSessionActive, cameraTrack, provider, apiKey, language, videoElementRef],
  );
}
