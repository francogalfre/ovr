import { selectFrameSize } from "@ovr/drawing/overlay/project";
import { computeSolidBox } from "@ovr/drawing/solid/anchor";
import type {
  SolidPlacement,
  SolidSync,
  SolidSyncRequest,
  Stage,
  SyncState,
} from "@ovr/drawing/solid/schema";

const MAXIMUM_STAGE_RESTART_COUNT = 3;

const RESTART_WINDOW_IN_MILLISECONDS = 60_000;

export function startSolidSync(request: SolidSyncRequest): SolidSync {
  const state: SyncState = { request, stage: null, restartTimes: [] };
  const unsubscribe = request.drawingStore.subscribe(() => {
    forgetRemovedSolids(request);
    refreshStage(state);
  });

  return {
    refresh: () => refreshStage(state),
    stop: () => {
      unsubscribe();
      releaseStage(state);
    },
  };
}

function refreshStage(state: SyncState): void {
  const placements = listPlacements(state.request);

  if (placements.length === 0) {
    releaseStage(state);
    return;
  }

  const current = (state.stage ??= state.request.createStage(() => restartStage(state)));

  showPlacements(state, current).catch((error: Error) => {
    if (state.stage === current) {
      abandonSolids(state, error.message);
    }
  });
}

async function showPlacements(state: SyncState, current: Promise<Stage>): Promise<void> {
  const ready = await current;

  if (state.stage === current) {
    ready.show(listPlacements(state.request), state.request.readCanvasSize());
  }
}

function restartStage(state: SyncState): void {
  const now = state.request.readTimeInMilliseconds();

  state.restartTimes = state.restartTimes.filter(
    (restartTime) => now - restartTime < RESTART_WINDOW_IN_MILLISECONDS,
  );
  state.restartTimes.push(now);
  state.request.reportFailure("context lost");

  if (state.restartTimes.length > MAXIMUM_STAGE_RESTART_COUNT) {
    abandonSolids(state, "context lost too often");
    return;
  }

  releaseStage(state);
  refreshStage(state);
}

function abandonSolids(state: SyncState, reason: string): void {
  state.request.reportFailure(reason);
  removeSolidDrawings(state.request);
}

function releaseStage(state: SyncState): void {
  const released = state.stage;

  state.stage = null;
  released
    ?.then((ready) => ready.dispose())
    .catch((error: Error) => state.request.reportFailure(error.message));
}

function forgetRemovedSolids({ drawingStore, solidStore }: SolidSyncRequest): void {
  const drawnIds = new Set(drawingStore.getDrawings().map((entry) => entry.drawing.id));

  for (const id of solidStore.listSolidIds()) {
    if (!drawnIds.has(id)) {
      solidStore.removeSolid(id);
    }
  }
}

function listPlacements(request: SolidSyncRequest): SolidPlacement[] {
  const canvasSize = request.readCanvasSize();
  const projection = {
    canvasSize,
    videoSize: selectFrameSize(request.readVideoSize(), canvasSize),
    isMirrored: request.isMirrored,
  };

  return request.drawingStore.getDrawings().flatMap((entry) => {
    const solid = request.solidStore.findSolid(entry.drawing.id);
    const box = solid === null ? null : computeSolidBox(entry, solid, projection);

    if (solid === null || box === null) {
      return [];
    }

    return [{ ...box, id: entry.drawing.id, model: solid.model, isVisible: entry.isVisible }];
  });
}

export function removeSolidDrawings({
  drawingStore,
  solidStore,
}: Pick<SolidSyncRequest, "drawingStore" | "solidStore">): void {
  for (const id of [...solidStore.listSolidIds(), ...solidStore.listSignIds()]) {
    drawingStore.removeDrawing(id);
    solidStore.removeSign(id);
  }
}
