import { createLiveSession } from "@ovr/live/session/factory";
import { describeTask } from "@ovr/shared/guide/context";
import { INSTRUCTION_DOCUMENTS } from "@ovr/shared/soul/documents";
import type { LiveToolOutput } from "@ovr/contracts/live/contract";

import { startMicrophone } from "@/audio/microphone";
import { createBrowserCameraCapture } from "@/camera/browser-capture";
import { debugLogs } from "@/debug/client";
import { createDebugIdentifier } from "@/debug/identifier";
import { taskStore } from "@/guide/store";
import { createLibraryLoader } from "@/library/load";
import { selectFrameSize } from "@/overlay/project";
import { drawingStore } from "@/overlay/store";
import { createOverlayPointLookup } from "@/overlay/tool";
import { buildSolid, createSceneLookup, createSupportCheck } from "@/solid/browser";
import { solidStore } from "@/solid/store";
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

const IS_PREVIEW_MIRRORED = true;

const DRAWING_DEADLINE_IN_MILLISECONDS = 4000;

const OBJECT_DEADLINE_IN_MILLISECONDS = 15_000;

const checkSolidSupport = createSupportCheck();

const loadLibrary = createLibraryLoader(browserFetch, debugLogs.logger("sketch"));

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
    readTaskContext: () => describeTask(taskStore.getMachine()),
    endTask: () => taskStore.setMachine(null),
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
    captureReference: createReferenceCapture(videoElement),
    findPoints: createOverlayPointLookup(browserFetch, logger),
    findSketch: createSketchLookup({ fetch: browserFetch, logger, loadLibrary }),
    readViewport: () => readViewport(videoElement),
    findScene: createSceneLookup(browserFetch, logger),
    checkSolidSupport,
    buildSolid,
    solidStore,
    objectDeadlineInMilliseconds: OBJECT_DEADLINE_IN_MILLISECONDS,
    isMirrored: IS_PREVIEW_MIRRORED,
    taskStore,
    drawingDeadlineInMilliseconds: DRAWING_DEADLINE_IN_MILLISECONDS,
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
