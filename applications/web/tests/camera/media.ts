import type { CameraCanvas, CameraDocument, CameraTimers } from "@/camera/schema";

export type FakeVideoTrack = {
  id: string;
  stop: () => void;
};

export function createFakeVideoTrack(): FakeVideoTrack {
  return { id: "camera-track", stop: () => {} };
}

export type FakeCameraDocument = CameraDocument & {
  setHidden: (isHidden: boolean) => void;
  listenerCount: () => number;
};

export function createFakeCameraDocument(): FakeCameraDocument {
  let isHidden = false;
  const listeners = new Set<() => void>();

  return {
    get hidden() {
      return isHidden;
    },
    addEventListener: (eventName, listener) => {
      if (eventName === "visibilitychange") {
        listeners.add(listener);
      }
    },
    removeEventListener: (eventName, listener) => {
      if (eventName === "visibilitychange") {
        listeners.delete(listener);
      }
    },
    setHidden: (nextIsHidden) => {
      isHidden = nextIsHidden;

      for (const listener of listeners) {
        listener();
      }
    },
    listenerCount: () => listeners.size,
  };
}

type ScheduledTimer = {
  id: number;
  callback: () => void;
  dueAtInMilliseconds: number;
};

export type FakeCameraTimers = CameraTimers & {
  advanceBy: (milliseconds: number) => void;
  pendingCount: () => number;
};

export function createFakeCameraTimers(): FakeCameraTimers {
  let currentTimeInMilliseconds = 0;
  let nextTimerId = 1;
  let scheduledTimers: ScheduledTimer[] = [];

  function scheduleTimeout(callback: () => void, delayInMilliseconds: number): number {
    const timerId = nextTimerId;

    nextTimerId += 1;
    scheduledTimers = [
      ...scheduledTimers,
      {
        id: timerId,
        callback,
        dueAtInMilliseconds: currentTimeInMilliseconds + delayInMilliseconds,
      },
    ];

    return timerId;
  }

  function cancelTimeout(timerId: number): void {
    scheduledTimers = scheduledTimers.filter((timer) => timer.id !== timerId);
  }

  function advanceBy(milliseconds: number): void {
    currentTimeInMilliseconds += milliseconds;

    const dueTimers = scheduledTimers
      .filter((timer) => timer.dueAtInMilliseconds <= currentTimeInMilliseconds)
      .toSorted(
        (firstTimer, secondTimer) =>
          firstTimer.dueAtInMilliseconds - secondTimer.dueAtInMilliseconds,
      );

    for (const timer of dueTimers) {
      if (!scheduledTimers.some((scheduledTimer) => scheduledTimer.id === timer.id)) {
        continue;
      }

      scheduledTimers = scheduledTimers.filter((scheduledTimer) => scheduledTimer.id !== timer.id);
      timer.callback();
    }
  }

  return {
    scheduleTimeout,
    cancelTimeout,
    advanceBy,
    pendingCount: () => scheduledTimers.length,
  };
}

export type FakeImageBitmap = ImageBitmap & {
  isClosed: boolean;
};

export function createFakeImageBitmap(
  widthInPixels: number,
  heightInPixels: number,
): FakeImageBitmap {
  const bitmap: FakeImageBitmap = {
    width: widthInPixels,
    height: heightInPixels,
    isClosed: false,
    close: () => {
      bitmap.isClosed = true;
    },
  };

  return bitmap;
}

type FakeCanvasDraw = {
  image: ImageBitmap;
  x: number;
  y: number;
  width: number;
  height: number;
};

export type FakeCameraCanvas = CameraCanvas & {
  draws: FakeCanvasDraw[];
  requestedQualities: number[];
  requestedMimeTypes: string[];
};

export type FakeCanvasFactory = {
  canvases: FakeCameraCanvas[];
  createCanvas: () => CameraCanvas;
};

export function createFakeCanvasFactory(
  createBlob: (canvas: FakeCameraCanvas, jpegQuality: number) => Blob | null,
): FakeCanvasFactory {
  const canvases: FakeCameraCanvas[] = [];

  function createCanvas(): CameraCanvas {
    const canvas: FakeCameraCanvas = {
      width: 0,
      height: 0,
      draws: [],
      requestedQualities: [],
      requestedMimeTypes: [],
      getContext: () => ({
        drawImage: (image, x, y, width, height) => {
          canvas.draws.push({ image, x, y, width, height });
        },
      }),
      toBlob: (callback, type, quality) => {
        canvas.requestedMimeTypes.push(type);
        canvas.requestedQualities.push(quality);
        callback(createBlob(canvas, quality));
      },
    };

    canvases.push(canvas);
    return canvas;
  }

  return { canvases, createCanvas };
}
