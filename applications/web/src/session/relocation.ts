import { createBrowserCameraCapture } from "@/camera/browser-capture";
import { cutBrowserOutlines } from "@/contour/browser";
import { addDeviceOutlines } from "@/contour/lookup";
import { debugLogs } from "@/debug/client";
import { createOverlayPointLookup } from "@/overlay/tool";
import { browserFetch } from "@/session/fetch";
import type { RelocationSettings } from "@/session/schema";
import { createReferenceCapture } from "@/tracking/capture";
import { createRelocation } from "@/tracking/relocate";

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
