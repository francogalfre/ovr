import type { Viewport } from "@ovr/drawing/screen/schema";
import { requestStepCheck } from "@ovr/live/check/check";
import { requestPhotoGuide } from "@ovr/live/photo/photo";
import { createLiveSession } from "@ovr/live/session/factory";
import { describeTask } from "@ovr/shared/guide/context";
import { describeMemory } from "@ovr/shared/memory/context";
import { OBJECT_TOOL_NAME } from "@ovr/shared/tools/object";
import { INSTRUCTION_DOCUMENTS } from "@ovr/shared/soul/documents";
import type { LiveToolOutput } from "@ovr/contracts/live/contract";
import { cutBrowserOutlines } from "@ovr/vision/contour/browser";
import { addDeviceOutlines } from "@ovr/vision/contour/lookup";
import { handsStore } from "@ovr/drawing/hands/store";
import { createLibraryLoader } from "@ovr/drawing/library/load";
import { selectFrameSize } from "@ovr/drawing/overlay/project";
import { drawingStore } from "@ovr/drawing/overlay/store";
import { createOverlayPointLookup } from "@ovr/drawing/overlay/lookup";
import { buildSolid, createSceneLookup, createSupportCheck } from "@ovr/drawing/solid/browser";
import { createSceneQueue } from "@ovr/drawing/solid/queue";
import { solidStore } from "@ovr/drawing/solid/store";
import { createReferenceCapture } from "@ovr/vision/tracking/capture";
import { startMicrophone } from "@ovr/copilot/audio/microphone";
import { watchBrowserMicrophone } from "@ovr/copilot/audio/browser";
import { debugLogs } from "@ovr/copilot/debug/client";
import { createDebugIdentifier } from "@ovr/copilot/debug/identifier";
import { searchStore } from "@ovr/copilot/find/store";
import { taskOwnership, taskStore } from "@ovr/copilot/guide/store";
import { readHeldKeys } from "@ovr/copilot/key/held";
import { memoryStore } from "@ovr/copilot/memory/client";
import { answerOnLiveCamera } from "@ovr/copilot/session/bound";
import { guardDrawingStore } from "@ovr/copilot/session/guard";
import type { SessionDependencies, SessionToolRequest } from "@ovr/copilot/session/schema";
import { answerToolCall } from "@ovr/copilot/tools/dispatch";
import { createSketchLookup } from "@ovr/copilot/tools/lookup";

import { createBrowserCameraCapture } from "@/camera/browser-capture";
import { isShowingLiveVideo } from "@/camera/live";
import { readRoomKeeper } from "@/room/conversation";
import { roomStore } from "@/room/store";
import { answerObjectToolCall } from "@/drawing/solid/tool";
import { createMicrophoneStarter } from "@/session/prepare";
import { browserFetch } from "@/session/fetch";
import type { BrowserSessionLaunch, BrowserSessionPorts } from "@/session/schema";

const DRAWING_DEADLINE_IN_MILLISECONDS = 4000;

const OBJECT_DEADLINE_IN_MILLISECONDS = 32_000;

const BROWSER_CLOCK = {
  now: () => performance.now(),
  wait: (milliseconds: number) =>
    new Promise<void>((resolve) => {
      window.setTimeout(resolve, milliseconds);
    }),
};

const MAXIMUM_SCENE_REQUEST_COUNT = 2;

const sceneQueue = createSceneQueue(MAXIMUM_SCENE_REQUEST_COUNT);

const checkSolidSupport = createSupportCheck();

const loadLibrary = createLibraryLoader(browserFetch, debugLogs.logger("sketch"));

function startDefaultMicrophone(): Promise<MediaStreamTrack> {
  return startMicrophone<MediaStreamTrack, MediaStream>({
    mediaDevices: window.isSecureContext ? navigator.mediaDevices : undefined,
  });
}

export function createBrowserSessionDependencies(
  ports: BrowserSessionPorts,
  launch: BrowserSessionLaunch | null = null,
): SessionDependencies {
  return {
    ...ports,
    documents: INSTRUCTION_DOCUMENTS,
    startMicrophone: createMicrophoneStarter({
      prepared: launch?.microphone ?? null,
      startDefault: startDefaultMicrophone,
    }),
    createSession: (options) => {
      memoryStore.noteSessionStart();
      taskOwnership.noteSessionStart();

      return createLiveSession(options);
    },
    createSessionIdentifier: createDebugIdentifier,
    createLogger: (settings, sessionId) => {
      debugLogs.addSecret(settings.apiKey);

      return debugLogs.logger(settings.provider).child({ sessionId });
    },
    answerTool: (request) => {
      const isRoomObject = request.toolCall.name === OBJECT_TOOL_NAME && roomStore.getState().isOn;
      const camera = isRoomObject
        ? { readCameraGeneration: () => 0, isCameraStarting: ports.isCameraStarting }
        : ports;

      return answerOnLiveCamera({
        toolName: request.toolCall.name,
        camera,
        answer: (isSameCamera) =>
          answerBrowserToolCall(request, ports, isRoomObject ? () => true : isSameCamera),
      });
    },
    watchMicrophone: watchBrowserMicrophone,
    clearDrawings: () => {
      drawingStore.clearDrawings();
      readRoomKeeper().forget();
    },
    readTaskContext: () => describeTask(taskStore.getMachine()),
    readMemoryContext: () => describeMemory(memoryStore.getSnapshot()),
    endTask: memoryStore.endConversation,
    forgetSearchView: searchStore.forgetView,
    forgetShownHands: handsStore.forgetShow,
  };
}

function answerBrowserToolCall(
  request: SessionToolRequest,
  { readVideoElement, isCameraStarting, showNotice }: BrowserSessionPorts,
  isSameCamera: () => boolean,
): Promise<LiveToolOutput> {
  const { toolCall, settings, sessionId } = request;
  const videoElement = readVideoElement();
  const logger = debugLogs.logger("overlay").child({ sessionId, callId: toolCall.callId });
  const isSameDrawingCamera = toolCall.name === OBJECT_TOOL_NAME ? () => true : isSameCamera;

  return answerToolCall(toolCall, {
    provider: settings.provider,
    apiKey: settings.apiKey,
    answerObject: answerObjectToolCall,
    answerRoom: async (call, dependencies) =>
      (await import("@/room/tool")).answerRoomToolCall(call, dependencies),
    placeRoomSketches: async (sketchRequest) =>
      (await import("@/room/sketch")).placeRoomSketches(sketchRequest),
    drawingStore: guardDrawingStore(drawingStore, request.isCurrentSession, isSameDrawingCamera),
    capture: createBrowserCameraCapture(videoElement),
    captureReference: createReferenceCapture(videoElement),
    findPoints: addDeviceOutlines(
      createOverlayPointLookup(browserFetch, logger),
      cutBrowserOutlines,
    ),
    findSketch: createSketchLookup({ fetch: browserFetch, logger, loadLibrary }),
    checkStep: (input) => requestStepCheck({ ...input, fetch: browserFetch, logger }),
    readPhoto: (input) => requestPhotoGuide({ ...input, fetch: browserFetch, logger }),
    language: settings.language,
    isCurrentSession: request.isCurrentSession,
    isSameCamera,
    isCameraLive: () => !isCameraStarting() && isShowingLiveVideo(videoElement),
    readCameraSource: () => videoElement?.srcObject ?? null,
    readViewport: () => readViewport(videoElement),
    findScene: createSceneLookup(browserFetch, logger),
    checkSolidSupport,
    buildSolid,
    solidStore,
    handsStore,
    objectDeadlineInMilliseconds: OBJECT_DEADLINE_IN_MILLISECONDS,
    isMirrored: videoElement?.dataset["mirrored"] !== "false",
    taskStore,
    searchStore,
    searchClock: BROWSER_CLOCK,
    solidClock: BROWSER_CLOCK,
    sceneQueue,
    showNotice,
    isPageHidden: () => document.hidden,
    memoryStore,
    room: roomStore,
    readHeldKeys,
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
