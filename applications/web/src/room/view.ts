import { MAXIMUM_PIXEL_RATIO } from "@/room/limits";
import { listRoomPlacements } from "@/room/placements";
import type { RoomPainter, RoomViewRequest, ViewState } from "@/room/schema/paint";

export function startRoomView(request: RoomViewRequest): () => void {
  const state: ViewState = { painter: null, isLoading: false, isStopped: false };
  const resizeObserver = new ResizeObserver(() => sizeCanvas(request.canvas));

  sizeCanvas(request.canvas);
  resizeObserver.observe(request.canvas);

  const stopListening = request.store.onFrame((pose, canvasSize) => {
    const isTracking = request.store.getState().status !== "lost";
    const placements = listRoomPlacements(request, isTracking);

    if (state.painter === null && placements.length > 0) {
      void loadPainter(request, state);
    }

    state.painter?.show(placements);
    state.painter?.draw(pose, canvasSize);
  });

  return () => {
    state.isStopped = true;
    stopListening();
    resizeObserver.disconnect();
    state.painter?.dispose();
  };
}

function sizeCanvas(canvas: HTMLCanvasElement): void {
  const ratio = Math.min(window.devicePixelRatio, MAXIMUM_PIXEL_RATIO);
  const width = Math.round(canvas.clientWidth * ratio);
  const height = Math.round(canvas.clientHeight * ratio);

  if (width > 0 && height > 0 && (canvas.width !== width || canvas.height !== height)) {
    canvas.width = width;
    canvas.height = height;
  }
}

async function loadPainter(request: RoomViewRequest, state: ViewState): Promise<void> {
  if (state.isLoading) {
    return;
  }

  state.isLoading = true;

  const { createRoomPainter } = await import("@/room/paint");
  const painter: RoomPainter = createRoomPainter(request.container);

  if (state.isStopped) {
    painter.dispose();
    return;
  }

  state.painter = painter;
}
