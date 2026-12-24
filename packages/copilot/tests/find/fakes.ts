import type { JsonObject, LiveToolOutput } from "@ovr/contracts/live/contract";
import type { ReferenceFrame } from "@ovr/contracts/overlay/drawing";
import type { PointFound } from "@ovr/contracts/point/schema";
import { answerToolCall } from "@ovr/copilot/tools/dispatch";
import type { ToolDependencies } from "@ovr/copilot/tools/schema";
import { createToolCall, createToolHarness } from "@ovr/copilot/tests/tools/fakes";

export const FRAME_WIDTH = 640;

export const FRAME_HEIGHT = 368;

const CELL_SIZE = 8;

function readNoise(column: number, row: number): number {
  const mixed = Math.imul(column + 1013, 374_761_393) ^ Math.imul(row + 733, 668_265_263);

  return (Math.imul(mixed ^ (mixed >>> 13), 1_274_126_177) >>> 0) % 200;
}

const scenes = new Map<string, ReferenceFrame>();

export function createScene(offsetX = 0, offsetY = 0): ReferenceFrame {
  const name = `${offsetX},${offsetY}`;
  const scene = scenes.get(name) ?? paintScene(offsetX, offsetY);

  scenes.set(name, scene);

  return { ...scene, pixels: scene.pixels.slice() };
}

function paintScene(offsetX: number, offsetY: number): ReferenceFrame {
  const pixels = Uint8Array.from({ length: FRAME_WIDTH * FRAME_HEIGHT }, (_, index) => {
    const x = (index % FRAME_WIDTH) + offsetX;
    const y = Math.floor(index / FRAME_WIDTH) + offsetY;

    return 30 + readNoise(Math.floor(x / CELL_SIZE), Math.floor(y / CELL_SIZE));
  });

  return { width: FRAME_WIDTH, height: FRAME_HEIGHT, pixels };
}

export function createFlatScene(level: number): ReferenceFrame {
  const pixels = new Uint8Array(FRAME_WIDTH * FRAME_HEIGHT).fill(level);

  return { width: FRAME_WIDTH, height: FRAME_HEIGHT, pixels };
}

export function seen(label: string, confidence = 0.95): PointFound {
  return { label, point: [500, 500], confidence };
}

export type FindWorld = {
  now: number;
  frame: () => ReferenceFrame;
  answer: () => Promise<PointFound[]>;
  onTick: () => void;
  sentAt: number[];
};

export function createFindHarness(overrides: Partial<ToolDependencies> = {}) {
  const world: FindWorld = {
    now: 0,
    frame: () => createScene(),
    answer: async () => [],
    onTick: () => {},
    sentAt: [],
  };
  const harness = createToolHarness({
    readViewport: () => ({
      videoSize: { width: FRAME_WIDTH, height: FRAME_HEIGHT },
      displaySize: { width: FRAME_WIDTH, height: FRAME_HEIGHT },
    }),
    captureReference: () => world.frame(),
    capture: async () => {
      world.sentAt.push(world.now);

      return new Blob([new Uint8Array([1])], { type: "image/jpeg" });
    },
    findPoints: async () => ({ found: await world.answer() }),
    searchClock: {
      now: () => world.now,
      wait: async (milliseconds) => {
        world.now += milliseconds;
        world.onTick();
      },
    },
    ...overrides,
  });

  function call(argumentsObject: JsonObject): Promise<LiveToolOutput> {
    return answerToolCall(createToolCall("find", argumentsObject), harness.dependencies);
  }

  function find(name = "keys"): Promise<LiveToolOutput> {
    return call({ things: [{ name }] });
  }

  return { ...harness, world, call, find };
}

export function createPlainSpotScene(offsetX = 0): ReferenceFrame {
  const { pixels, width, height } = createScene(offsetX);
  const painted = pixels.map((level, index) => {
    const x = (index % width) + offsetX;
    const y = Math.floor(index / width);
    const isOnSpot = x >= 280 && x < 360 && y >= 144 && y < 224;

    return isOnSpot ? 245 : level;
  });

  return { width, height, pixels: painted };
}

export function createSceneWithSmallThing(): ReferenceFrame {
  const { pixels, width, height } = createScene();
  const painted = pixels.map((level, index) => {
    const x = index % width;
    const y = Math.floor(index / width);

    return x >= 100 && x < 130 && y >= 100 && y < 114 ? 250 : level;
  });

  return { width, height, pixels: painted };
}

function isOnScrew(x: number, y: number): boolean {
  return y >= 176 && y < 192 && x >= 92 && x < 540 && (x + 8) % 20 < 14;
}

export function createScrewRowScene(offsetX = 0, isOnFlatSurface = false): ReferenceFrame {
  const { pixels, width, height } = isOnFlatSurface ? createFlatScene(128) : createScene(offsetX);
  const painted = pixels.map((level, index) => {
    const x = (index % width) + offsetX;
    const y = Math.floor(index / width);

    if (!isOnScrew(x, y)) {
      return level;
    }

    return (Math.floor(((x + 8) % 20) / 5) + Math.floor(y / 5)) % 2 === 0 ? 10 : 245;
  });

  return { width, height, pixels: painted };
}

export function createTiledScene(offsetX = 0): ReferenceFrame {
  const { pixels, width, height } = createScene();
  const painted = pixels.map((_, index) => {
    const x = ((index % width) + offsetX) % 64;
    const y = Math.floor(index / width) % 64;

    return pixels[y * width + x] ?? 0;
  });

  return { width, height, pixels: painted };
}
