// Follows the drawing store: a stage exists only while some mark carries hands.
import type { DrawingStore, DrawingEntry } from "@ovr/contracts/overlay/drawing";
import type { PixelSize } from "@ovr/contracts/overlay/schema";

import type { HandPlacement, HandsStage } from "@ovr/drawing/hands/scene/schema";
import type { HandsStore } from "@ovr/drawing/hands/store";
import { computeDrawingAppearance } from "@ovr/drawing/overlay/motion";
import { projectBox, selectFrameSize } from "@ovr/drawing/overlay/project";
import type { ProjectionRequest } from "@ovr/drawing/overlay/schema";

const MAXIMUM_STAGE_RESTART_COUNT = 3;

const REFRESH_INTERVAL_IN_MILLISECONDS = 100;

export type HandsSyncRequest = {
  drawingStore: DrawingStore;
  handsStore: HandsStore;
  readCanvasSize: () => PixelSize;
  readVideoSize: () => PixelSize;
  createStage: (onContextLost: () => void) => Promise<HandsStage>;
  reportFailure: (reason: string) => void;
  readTimeInMilliseconds: () => number;
};

export type HandsSync = { stop: () => void };

type State = { request: HandsSyncRequest; stage: Promise<HandsStage> | null; restartCount: number };

export function startHandsSync(request: HandsSyncRequest): HandsSync {
  const state: State = { request, stage: null, restartCount: 0 };
  const unsubscribe = request.drawingStore.subscribe(() => {
    forgetRemoved(request);
    refresh(state);
  });
  const timer = setInterval(() => refresh(state), REFRESH_INTERVAL_IN_MILLISECONDS);

  refresh(state);

  return {
    stop: () => {
      unsubscribe();
      clearInterval(timer);
      release(state);
    },
  };
}

function refresh(state: State): void {
  if (listPlacements(state.request).length === 0) {
    release(state);
    return;
  }

  const current = (state.stage ??= state.request.createStage(() => restart(state)));

  show(state, current).catch((error: Error) => {
    if (state.stage === current) {
      abandon(state, error.message);
    }
  });
}

async function show(state: State, current: Promise<HandsStage>): Promise<void> {
  const stage = await current;

  if (state.stage === current) {
    stage.show(listPlacements(state.request), state.request.readCanvasSize());
  }
}

function restart(state: State): void {
  state.restartCount += 1;
  state.request.reportFailure("context lost");

  if (state.restartCount > MAXIMUM_STAGE_RESTART_COUNT) {
    abandon(state, "context lost too often");
    return;
  }

  release(state);
  refresh(state);
}

function abandon(state: State, reason: string): void {
  state.request.reportFailure(reason);

  for (const id of state.request.handsStore.listIds()) {
    state.request.drawingStore.removeDrawing(id);
  }
}

function release(state: State): void {
  const released = state.stage;

  state.stage = null;
  released
    ?.then((stage) => stage.dispose())
    .catch((error: Error) => state.request.reportFailure(error.message));
}

function forgetRemoved({ drawingStore, handsStore }: HandsSyncRequest): void {
  const drawnIds = new Set(drawingStore.getDrawings().map((entry) => entry.drawing.id));

  for (const id of handsStore.listIds()) {
    if (!drawnIds.has(id)) {
      handsStore.remove(id);
    }
  }
}

export function listPlacements(request: HandsSyncRequest): HandPlacement[] {
  const canvasSize = request.readCanvasSize();
  const projection = {
    canvasSize,
    videoSize: selectFrameSize(request.readVideoSize(), canvasSize),
    isMirrored: false,
  };

  return request.drawingStore
    .getDrawings()
    .flatMap((entry) => placeEntry(request, entry, projection));
}

function placeEntry(
  request: HandsSyncRequest,
  entry: DrawingEntry,
  projection: ProjectionRequest,
): HandPlacement[] {
  const { drawing } = entry;
  const hands = request.handsStore.find(drawing.id);

  if (hands === null || drawing.kind !== "box") {
    return [];
  }

  const box = projectBox(drawing.box, projection);
  const appearance = computeDrawingAppearance(entry, request.readTimeInMilliseconds(), false);

  return [
    {
      ...hands,
      id: drawing.id,
      center: { x: box.x + box.width / 2, y: box.y + box.height / 2 },
      widthInPixels: box.width,
      heightInPixels: box.height,
      turnInRadians: drawing.turn ?? 0,
      opacity: appearance.opacity,
    },
  ];
}
