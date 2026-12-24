import { cutBrowserOutlines } from "@ovr/vision/contour/browser";
import { addDeviceOutlines } from "@ovr/vision/contour/lookup";
import { createOverlayPointLookup } from "@ovr/drawing/overlay/lookup";
import { createReferenceCapture } from "@ovr/vision/tracking/capture";
import { createRelocation } from "@ovr/vision/tracking/relocate";
import { debugLogs } from "@ovr/copilot/debug/client";

import { createBrowserCameraCapture } from "@/camera/browser-capture";
import { browserFetch } from "@/session/fetch";
import type { RelocationSettings } from "@/session/schema";

export function createBrowserRelocation(
  settings: RelocationSettings,
  videoElement: HTMLVideoElement,
): ReturnType<typeof createRelocation> {
  const logger = debugLogs.logger("overlay");

  return createRelocation({
    provider: settings.provider,
    apiKey: settings.apiKey,
    capture: createBrowserCameraCapture(videoElement),
    captureReference: createReferenceCapture(videoElement),
    findPoints: addDeviceOutlines(
      createOverlayPointLookup(browserFetch, logger),
      cutBrowserOutlines,
    ),
    logger,
  });
}
