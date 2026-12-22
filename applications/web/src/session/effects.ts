import { useEffect } from "react";

import { useScreenAwake } from "@/session/awake";
import type { SessionEffectsRequest } from "@/session/schema";
import { useStepRedraw } from "@/session/redraw";
import { useMarkTracking } from "@/session/tracking";

export function useSessionEffects(request: SessionEffectsRequest): void {
  const { controller, cameraTrack, isSessionActive } = request;

  useEffect(
    function shareCameraWithSession() {
      controller.shareCamera(cameraTrack);
    },
    [controller, cameraTrack],
  );

  useScreenAwake(isSessionActive);
  useMarkTracking(request);
  useStepRedraw(request);
}
