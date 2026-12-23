import { CENTER_POINT, SURFACE_SEARCH_INTERVAL_IN_MILLISECONDS } from "@/room/limits";
import type { RoomCameraRequest, RoomListeners, RoomStream } from "@/room/schema/camera";
import type { RoomFailure } from "@/room/schema/state";
import { findSpot } from "@/room/spot";

const ignoreEndedListener = (): void => {};

export function openRoomCamera<Stream extends RoomStream>(
  request: RoomCameraRequest<Stream>,
): () => void {
  const { adapter, store, canvas, logger } = request;
  let isOpen = true;
  let stream: Stream | null = null;
  let releaseEndedListener = ignoreEndedListener;

  function stop(): void {
    if (!isOpen) {
      return;
    }

    isOpen = false;
    releaseEndedListener();
    releaseEndedListener = ignoreEndedListener;
    adapter.stop();

    if (stream !== null) {
      stopRoomStream(stream);
      stream = null;
    }
  }

  function fail(failure: RoomFailure): void {
    if (!isOpen) {
      return;
    }

    stop();
    store.turnOff(failure);
  }

  function receiveStream(nextStream: Stream): void {
    if (!isOpen) {
      stopRoomStream(nextStream);
      return;
    }

    if (stream !== null && stream !== nextStream) {
      stopRoomStream(stream);
    }

    releaseEndedListener();
    stream = nextStream;
    releaseEndedListener = showRoomStream(request, nextStream, () => isOpen, fail);
  }

  request.reportStatus("starting");
  store.connectPoints(adapter.readPoints);

  void adapter
    .start({ canvas, listeners: listenToRoom(request, () => isOpen, receiveStream, fail) })
    .catch((error: Error) => {
      if (!isOpen) {
        return;
      }

      logger.warn("room.camera.failed", { reason: error.message });
      fail("failed");
    });

  return function closeRoomCamera(): void {
    stop();
  };
}

function listenToRoom<Stream extends RoomStream>(
  request: RoomCameraRequest<Stream>,
  isOpen: () => boolean,
  receiveStream: (stream: Stream) => void,
  fail: (failure: RoomFailure) => void,
): RoomListeners<Stream> {
  const { store, canvas, readTime, logger } = request;
  let searchedAt = 0;

  return {
    onStream: (stream) => receiveStream(stream),
    onPose: (pose) => {
      if (isOpen()) {
        store.recordPose(pose, { width: canvas.width, height: canvas.height });
      }
    },
    onTracking: (isTracking) => {
      if (!isOpen()) {
        return;
      }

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
    onFailure: () => {
      if (!isOpen()) {
        return;
      }

      logger.warn("room.camera.failed", { reason: "engine" });
      fail("failed");
    },
  };
}

function showRoomStream<Stream extends RoomStream>(
  request: RoomCameraRequest<Stream>,
  stream: Stream,
  isOpen: () => boolean,
  fail: (failure: RoomFailure) => void,
): () => void {
  request.showStream(stream);
  request.reportStatus("live");

  const track = stream.getVideoTracks()[0];

  if (track === undefined) {
    return (): void => {};
  }

  const handleEnded = (): void => {
    if (!isOpen()) {
      return;
    }

    request.logger.warn("room.camera.interrupted", { reason: "track ended" });
    fail("interrupted");
  };

  track.addEventListener("ended", handleEnded);

  return function stopListeningToEnded(): void {
    track.removeEventListener("ended", handleEnded);
  };
}

function stopRoomStream(stream: RoomStream): void {
  for (const track of stream.getTracks()) {
    track.stop();
  }
}

function searchSurface<Stream extends RoomStream>({ store }: RoomCameraRequest<Stream>): void {
  store.reportStatus("searching");

  const view = store.readView();

  if (view !== null && findSpot({ view, point: CENTER_POINT }) !== null) {
    store.reportStatus("ready");
  }
}
