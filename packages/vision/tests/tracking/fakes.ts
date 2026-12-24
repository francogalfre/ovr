import type { PixelPoint } from "@ovr/contracts/overlay/schema";

import type {
  GrayFrame,
  TrackingWorker,
  TrackingWorkerCommand,
  TrackingWorkerResponse,
} from "@ovr/vision/tracking/schema";

export type TexturedFrameRequest = {
  width: number;
  height: number;
  offsetX: number;
  offsetY: number;
  seed: number;
};

export type FakeTrackingWorker = TrackingWorker & {
  commands: TrackingWorkerCommand[];
  isTerminated: boolean;
  emit: (response: TrackingWorkerResponse) => void;
};

export type FakeScheduler = {
  task: (() => void) | null;
  intervalInMilliseconds: number | null;
  stopCallCount: number;
  schedule: (task: () => void, intervalInMilliseconds: number) => () => void;
  run: () => void;
};

function textureValue(x: number, y: number, seed: number): number {
  const frequencyX = 0.13 + (seed % 5) * 0.02;
  const frequencyY = 0.17 + (seed % 7) * 0.015;
  const value =
    Math.sin(x * frequencyX + seed * 1.7) * Math.cos(y * frequencyY - seed * 0.9) +
    0.5 * Math.sin((x + y) * 0.09 + seed * 2.3);

  return Math.round(Math.min(255, Math.max(0, 128 + 60 * value)));
}

export function createTexturedFrame(request: TexturedFrameRequest): GrayFrame {
  const pixels = new Uint8Array(request.width * request.height);

  for (let y = 0; y < request.height; y += 1) {
    for (let x = 0; x < request.width; x += 1) {
      pixels[y * request.width + x] = textureValue(
        x - request.offsetX,
        y - request.offsetY,
        request.seed,
      );
    }
  }

  return { width: request.width, height: request.height, pixels };
}

export function createFlatFrame(width: number, height: number, value: number): GrayFrame {
  const pixels = new Uint8Array(width * height);

  pixels.fill(value);

  return { width, height, pixels };
}

export function normalizedPointFromPixel(point: PixelPoint, width: number, height: number) {
  return {
    x: (point.x / width) * 1000,
    y: (point.y / height) * 1000,
  };
}

export function createFakeTrackingWorker(): FakeTrackingWorker {
  const listeners: Array<(event: MessageEvent<TrackingWorkerResponse>) => void> = [];
  const worker: FakeTrackingWorker = {
    commands: [],
    isTerminated: false,
    postMessage(command: TrackingWorkerCommand) {
      worker.commands.push(command);
    },
    addEventListener(
      type: "message",
      listener: (event: MessageEvent<TrackingWorkerResponse>) => void,
    ) {
      if (type === "message") {
        listeners.push(listener);
      }
    },
    removeEventListener(
      type: "message",
      listener: (event: MessageEvent<TrackingWorkerResponse>) => void,
    ) {
      if (type !== "message") {
        return;
      }

      const index = listeners.indexOf(listener);

      if (index !== -1) {
        listeners.splice(index, 1);
      }
    },
    terminate() {
      worker.isTerminated = true;
    },
    emit(response: TrackingWorkerResponse) {
      const event = new MessageEvent<TrackingWorkerResponse>("message", { data: response });

      for (const listener of listeners) {
        listener(event);
      }
    },
  };

  return worker;
}

export function createFakeScheduler(): FakeScheduler {
  const scheduler: FakeScheduler = {
    task: null,
    intervalInMilliseconds: null,
    stopCallCount: 0,
    schedule(task: () => void, intervalInMilliseconds: number) {
      scheduler.task = task;
      scheduler.intervalInMilliseconds = intervalInMilliseconds;

      return function stopScheduledTask(): void {
        scheduler.stopCallCount += 1;
        scheduler.task = null;
      };
    },
    run() {
      if (scheduler.task !== null) {
        scheduler.task();
      }
    },
  };

  return scheduler;
}

const NOISE_CELL_IN_PIXELS = 7;

function hashValue(x: number, y: number): number {
  const mixed = Math.imul(x, 374761393) ^ Math.imul(y, 668265263);
  const scrambled = Math.imul(mixed ^ (mixed >>> 13), 1274126177);

  return ((scrambled ^ (scrambled >>> 16)) >>> 0) % 256;
}

function blend(start: number, end: number, ratio: number): number {
  return start + (end - start) * ratio;
}

function noiseValue(x: number, y: number): number {
  const column = Math.floor(x / NOISE_CELL_IN_PIXELS);
  const row = Math.floor(y / NOISE_CELL_IN_PIXELS);
  const horizontal = x / NOISE_CELL_IN_PIXELS - column;
  const vertical = y / NOISE_CELL_IN_PIXELS - row;
  const top = blend(hashValue(column, row), hashValue(column + 1, row), horizontal);
  const bottom = blend(hashValue(column, row + 1), hashValue(column + 1, row + 1), horizontal);

  return Math.round(blend(top, bottom, vertical));
}

export function createNoiseFrame(offsetX: number, offsetY: number): GrayFrame {
  const width = 640;
  const height = 360;
  const pixels = new Uint8Array(width * height);

  for (let index = 0; index < pixels.length; index += 1) {
    pixels[index] = noiseValue((index % width) - offsetX, Math.floor(index / width) - offsetY);
  }

  return { width, height, pixels };
}

export type FrameMotion = {
  scale: number;
  turnInRadians: number;
};

export function moveWithFrame(motion: FrameMotion, point: PixelPoint): PixelPoint {
  const cosine = Math.cos(motion.turnInRadians) * motion.scale;
  const sine = Math.sin(motion.turnInRadians) * motion.scale;
  const x = point.x - 320;
  const y = point.y - 180;

  return { x: 320 + cosine * x - sine * y, y: 180 + sine * x + cosine * y };
}

export function createMovedNoiseFrame(motion: FrameMotion): GrayFrame {
  const width = 640;
  const height = 360;
  const pixels = new Uint8Array(width * height);
  const back = { scale: 1 / motion.scale, turnInRadians: -motion.turnInRadians };

  for (let index = 0; index < pixels.length; index += 1) {
    const source = moveWithFrame(back, { x: index % width, y: Math.floor(index / width) });

    pixels[index] = noiseValue(source.x, source.y);
  }

  return { width, height, pixels };
}

export function createSteppingClock(stepInMilliseconds: number): () => number {
  let nowInMilliseconds = 0;

  return () => {
    nowInMilliseconds += stepInMilliseconds;

    return nowInMilliseconds;
  };
}
