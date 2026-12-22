import { selectFrameSize } from "@/overlay/project";
import { computeSolidBox } from "@/solid/anchor";
import type { SolidPlacement, SolidSync, SolidSyncRequest, Stage } from "@/solid/schema";

export function startSolidSync(request: SolidSyncRequest): SolidSync {
  let stage: Promise<Stage> | null = null;

  function refresh(): void {
    const placements = listPlacements(request);

    if (placements.length === 0) {
      releaseStage();
      return;
    }

    stage ??= request.createStage();
    showPlacements(stage).catch((error: Error) => {
      request.reportFailure(error.message);
    });
  }

  async function showPlacements(current: Promise<Stage>): Promise<void> {
    const ready = await current;

    if (stage === current) {
      ready.show(listPlacements(request), request.readCanvasSize());
    }
  }

  function releaseStage(): void {
    void stage?.then((ready) => ready.dispose()).catch(() => request.reportFailure("dispose"));
    stage = null;
  }

  const unsubscribe = request.drawingStore.subscribe(() => {
    forgetRemovedSolids(request);
    refresh();
  });

  return {
    refresh,
    stop: () => {
      unsubscribe();
      releaseStage();
    },
  };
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

    return [{ ...box, id: entry.drawing.id, source: solid.source, isVisible: entry.isVisible }];
  });
}

export function removeSolidDrawings({
  drawingStore,
  solidStore,
}: Pick<SolidSyncRequest, "drawingStore" | "solidStore">): void {
  for (const id of solidStore.listSolidIds()) {
    drawingStore.removeDrawing(id);
  }
}
