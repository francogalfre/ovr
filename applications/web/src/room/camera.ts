import type { RoomFailure } from "@ovr/drawing/room/state";

import {
  CENTER_POINT,
  ROOM_START_DEADLINE_IN_MILLISECONDS,
  SURFACE_SEARCH_INTERVAL_IN_MILLISECONDS,
} from "@/room/limits";
import type { RoomCameraRequest, RoomListeners, RoomStream } from "@/room/schema/camera";
import { findSpot } from "@/room/spot";

const ignoreEndedListener = (): void => {};

type CameraRun<Stream extends RoomStream> = {
  request: RoomCameraRequest<Stream>;
  isOpen: boolean;
  stream: Stream | null;
  releaseEndedListener: () => void;
  cancelDeadline: () => void;
};

export function openRoomCamera<Stream extends RoomStream>(
  request: RoomCameraRequest<Stream>,
): () => void {
  const run: CameraRun<Stream> = {
    request,
    isOpen: true,
    stream: null,
    releaseEndedListener: ignoreEndedListener,
    cancelDeadline: ignoreEndedListener,
  };

  request.reportStatus("starting");
  request.store.connectPoints(request.adapter.readPoints);
  startDeadline(run);
  startAdapter(run);

  return () => stopCamera(run);
}

function startDeadline<Stream extends RoomStream>(run: CameraRun<Stream>): void {
  const { timers, logger } = run.request;
  const timerId = timers.scheduleTimeout(() => {
    logger.warn("room.camera.failed", { reason: "deadline" });
    failCamera(run, "failed");
  }, ROOM_START_DEADLINE_IN_MILLISECONDS);

  run.cancelDeadline = () => timers.cancelTimeout(timerId);
}

function startAdapter<Stream extends RoomStream>(run: CameraRun<Stream>): void {
  const { request } = run;
  const listeners = listenToRoom(
    request,
    () => run.isOpen,
    (stream) => receiveStream(run, stream),
    (failure) => failCamera(run, failure),
    () => run.cancelDeadline(),
    () => (run.stream === null ? "failed" : "interrupted"),
  );

  void request.adapter
    .start({ canvas: request.canvas, listeners })
    .catch((error: Error) => failStart(run, error));
}

function failStart<Stream extends RoomStream>(run: CameraRun<Stream>, error: Error): void {
  if (!run.isOpen) {
    return;
  }

  run.request.logger.warn("room.camera.failed", { reason: error.message });
  failCamera(run, "failed");
}

function receiveStream<Stream extends RoomStream>(
  run: CameraRun<Stream>,
  nextStream: Stream,
): void {
  const { request } = run;

  if (!run.isOpen) {
    stopRoomStream(nextStream);
    return;
  }

  run.cancelDeadline();

  if (run.stream !== null && run.stream !== nextStream) {
    stopRoomStream(run.stream);
  }

  run.releaseEndedListener();
  run.stream = nextStream;
  run.releaseEndedListener = showRoomStream(
    request,
    nextStream,
    () => run.isOpen,
    (failure) => failCamera(run, failure),
  );
}

function failCamera<Stream extends RoomStream>(run: CameraRun<Stream>, failure: RoomFailure): void {
  if (!run.isOpen) {
    return;
  }

  stopCamera(run);
  run.request.fail(failure);
}

function stopCamera<Stream extends RoomStream>(run: CameraRun<Stream>): void {
  if (!run.isOpen) {
    return;
  }

  run.isOpen = false;
  run.cancelDeadline();
  run.releaseEndedListener();
  run.releaseEndedListener = ignoreEndedListener;
  run.request.adapter.stop();

  if (run.stream !== null) {
    stopRoomStream(run.stream);
    run.stream = null;
  }
}

function listenToRoom<Stream extends RoomStream>(
  request: RoomCameraRequest<Stream>,
  isOpen: () => boolean,
  onNewStream: (stream: Stream) => void,
  fail: (failure: RoomFailure) => void,
  onAsking: () => void,
  describeFailure: () => RoomFailure,
): RoomListeners<Stream> {
  const { store, canvas, readTime, logger } = request;
  let searchedAt = 0;

  return {
    onStream: (stream) => onNewStream(stream),
    onAsking: () => onAsking(),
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
      fail(describeFailure());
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
