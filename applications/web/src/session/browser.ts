import { createLiveSession } from "@ovr/live/session/factory";
import { INSTRUCTION_DOCUMENTS } from "@ovr/shared/soul/documents";
import type { LiveToolOutput } from "@ovr/contracts/live/contract";

import { startMicrophone } from "@/audio/microphone";
import { createBrowserCameraCapture } from "@/camera/browser-capture";
import { debugLogs } from "@/debug/client";
import { createDebugIdentifier } from "@/debug/identifier";
import { selectFrameSize } from "@/overlay/project";
import { drawingStore } from "@/overlay/store";
import { createOverlayPointLookup } from "@/overlay/tool";
import { guardDrawingStore } from "@/session/guard";
import type {
  BrowserSessionPorts,
  SessionDependencies,
  SessionToolRequest,
} from "@/session/schema";
import { answerToolCall } from "@/tools/dispatch";
import { createSketchLookup } from "@/tools/lookup";
import type { Viewport } from "@/tools/schema";

const IS_PREVIEW_MIRRORED = true;

export function createBrowserSessionDependencies(ports: BrowserSessionPorts): SessionDependencies {
  return {
    ...ports,
    documents: INSTRUCTION_DOCUMENTS,
    startMicrophone: () => startMicrophone({ mediaDevices: navigator.mediaDevices }),
    createSession: createLiveSession,
    createSessionIdentifier: createDebugIdentifier,
    createLogger: (settings, sessionId) => {
      debugLogs.addSecret(settings.apiKey);

      return debugLogs.logger(settings.provider).child({ sessionId });
    },
    answerTool: (request) => answerBrowserToolCall(request, ports.readVideoElement()),
    clearDrawings: drawingStore.clearDrawings,
  };
}

function answerBrowserToolCall(
  request: SessionToolRequest,
  videoElement: HTMLVideoElement | null,
): Promise<LiveToolOutput> {
  const { toolCall, settings, sessionId } = request;
  const logger = debugLogs.logger("overlay").child({ sessionId, callId: toolCall.callId });

  return answerToolCall(toolCall, {
    provider: settings.provider,
    apiKey: settings.apiKey,
    drawingStore: guardDrawingStore(drawingStore, request.isCurrentSession),
    capture: createBrowserCameraCapture(videoElement),
    findPoints: createOverlayPointLookup(browserFetch, logger),
    findSketch: createSketchLookup(browserFetch, logger),
    readViewport: () => readViewport(videoElement),
    isMirrored: IS_PREVIEW_MIRRORED,
    logger,
  });
}

function browserFetch(url: string, options: RequestInit): Promise<Response> {
  return fetch(url, options);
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
