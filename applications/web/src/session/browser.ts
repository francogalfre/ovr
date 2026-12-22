import { createLiveSession } from "@ovr/live/session/factory";
import { INSTRUCTION_DOCUMENTS } from "@ovr/shared/soul/documents";
import { OVERLAY_TOOL_NAME } from "@ovr/shared/tools/overlay";
import { SKETCH_TOOL_NAME } from "@ovr/shared/tools/sketch";
import type { LiveToolOutput } from "@ovr/contracts/live/contract";

import { startMicrophone } from "@/audio/microphone";
import { createBrowserCameraCapture } from "@/camera/browser-capture";
import { debugLogs } from "@/debug/client";
import { createDebugIdentifier } from "@/debug/identifier";
import { createLibraryLoader } from "@/library/load";
import { selectFrameSize } from "@/overlay/project";
import { drawingStore } from "@/overlay/store";
import { createOverlayPointLookup } from "@/overlay/tool";
import { browserFetch } from "@/session/fetch";
import { guardDrawingStore } from "@/session/guard";
import type {
  BrowserSessionPorts,
  SessionDependencies,
  SessionToolRequest,
} from "@/session/schema";
import { answerToolCall } from "@/tools/dispatch";
import { createSketchLookup } from "@/tools/lookup";
import type { Viewport } from "@/tools/schema";
import { createReferenceCapture } from "@/tracking/capture";

const CAMERA_CHANGED_OUTPUT = {
  error: "The camera changed while drawing, so nothing was shown. Try again on the new view.",
};

const CAMERA_BOUND_TOOL_NAMES: ReadonlySet<string> = new Set([OVERLAY_TOOL_NAME, SKETCH_TOOL_NAME]);

const loadLibrary = createLibraryLoader(browserFetch, debugLogs.logger("sketch"));

export function createBrowserSessionDependencies(ports: BrowserSessionPorts): SessionDependencies {
  return {
    ...ports,
    documents: INSTRUCTION_DOCUMENTS,
    startMicrophone: () =>
      startMicrophone({
        mediaDevices: window.isSecureContext ? navigator.mediaDevices : undefined,
      }),
    createSession: createLiveSession,
    createSessionIdentifier: createDebugIdentifier,
    createLogger: (settings, sessionId) => {
      debugLogs.addSecret(settings.apiKey);

      return debugLogs.logger(settings.provider).child({ sessionId });
    },
    answerTool: (request) => answerForCurrentCamera(request, ports),
    clearDrawings: drawingStore.clearDrawings,
  };
}

async function answerForCurrentCamera(
  request: SessionToolRequest,
  ports: BrowserSessionPorts,
): Promise<LiveToolOutput> {
  const generation = ports.readCameraGeneration();
  const isSameCamera = (): boolean => ports.readCameraGeneration() === generation;
  const output = await answerBrowserToolCall(request, ports.readVideoElement(), isSameCamera);
  const isCameraBound = CAMERA_BOUND_TOOL_NAMES.has(request.toolCall.name);

  return isCameraBound && !isSameCamera() ? CAMERA_CHANGED_OUTPUT : output;
}

function answerBrowserToolCall(
  request: SessionToolRequest,
  videoElement: HTMLVideoElement | null,
  isSameCamera: () => boolean,
): Promise<LiveToolOutput> {
  const { toolCall, settings, sessionId } = request;
  const logger = debugLogs.logger("overlay").child({ sessionId, callId: toolCall.callId });

  return answerToolCall(toolCall, {
    provider: settings.provider,
    apiKey: settings.apiKey,
    drawingStore: guardDrawingStore(drawingStore, request.isCurrentSession, isSameCamera),
    capture: createBrowserCameraCapture(videoElement),
    captureReference: createReferenceCapture(videoElement),
    findPoints: createOverlayPointLookup(browserFetch, logger),
    findSketch: createSketchLookup({ fetch: browserFetch, logger, loadLibrary }),
    readViewport: () => readViewport(videoElement),
    isMirrored: videoElement?.dataset["mirrored"] !== "false",
    logger,
  });
}

function readViewport(videoElement: HTMLVideoElement | null): Viewport {
  const displaySize = {
    width: videoElement?.clientWidth ?? window.innerWidth,
    height: videoElement?.clientHeight ?? window.innerHeight,
  };
  const videoSize = {
    width: videoElement?.videoWidth ?? 0,
    height: videoElement?.videoHeight ?? 0,
  };

  return { displaySize, videoSize: selectFrameSize(videoSize, displaySize) };
}
