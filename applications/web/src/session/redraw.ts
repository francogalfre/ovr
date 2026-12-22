import { useEffect } from "react";

import type { SessionEffectsRequest } from "@/session/schema";

export function useStepRedraw(request: SessionEffectsRequest): void {
  const { controller, openCameraTrack, videoElementRef } = request;

  useEffect(
    function redrawStepOnNewCamera() {
      const videoElement = videoElementRef.current;

      if (openCameraTrack === null || videoElement === null) {
        return;
      }

      if (videoElement.readyState >= HTMLMediaElement.HAVE_CURRENT_DATA) {
        controller.redrawStep();
        return;
      }

      videoElement.addEventListener("loadeddata", controller.redrawStep, { once: true });

      return () => videoElement.removeEventListener("loadeddata", controller.redrawStep);
    },
    [controller, openCameraTrack, videoElementRef],
  );
}
