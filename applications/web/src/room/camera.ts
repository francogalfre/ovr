import { CENTER_POINT, SURFACE_SEARCH_INTERVAL_IN_MILLISECONDS } from "@/room/limits";
import type { RoomCameraRequest, RoomListeners } from "@/room/schema/camera";
import { findSpot } from "@/room/spot";

export function openRoomCamera(request: RoomCameraRequest): () => void {
  const { adapter, store, canvas } = request;
  let isOpen = true;

  request.reportStatus("starting");
  store.connectPoints(adapter.readPoints);
  adapter
    .start({ canvas, listeners: listenToRoom(request, () => isOpen) })
    .catch(() => store.turnOff("failed"));

  return function closeRoomCamera(): void {
    isOpen = false;
    adapter.stop();
  };
}

function listenToRoom(request: RoomCameraRequest, isOpen: () => boolean): RoomListeners {
  const { store, canvas, readTime } = request;
  let searchedAt = 0;

  return {
    onStream: (stream) => showRoomStream(request, stream, isOpen),
    onPose: (pose) => {
      store.recordPose(pose, { width: canvas.width, height: canvas.height });
    },
    onTracking: (isTracking) => {
      if (!isTracking) {
        store.reportStatus("lost");
        return;
      }

      const isDue = readTime() - searchedAt >= SURFACE_SEARCH_INTERVAL_IN_MILLISECONDS;

      if (store.getState().status !== "ready" && isDue) {
        searchedAt = readTime();
        searchSurface(request);
      }
    },
    onFailure: () => store.turnOff("failed"),
  };
}

function showRoomStream(
  request: RoomCameraRequest,
  stream: MediaStream,
  isOpen: () => boolean,
): void {
  request.showStream(stream);
  request.reportStatus("live");

  stream.getVideoTracks()[0]?.addEventListener("ended", () => {
    if (isOpen()) {
      request.store.turnOff("interrupted");
    }
  });
}

function searchSurface({ store }: RoomCameraRequest): void {
  store.reportStatus("searching");

  const view = store.readView();

  if (view !== null && findSpot({ view, point: CENTER_POINT }) !== null) {
    store.reportStatus("ready");
  }
}
