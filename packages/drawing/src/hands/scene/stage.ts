// The loop that paints the hands at 30 frames per second while the page is visible.
import { Scene } from "three";

import type { PixelSize } from "@ovr/contracts/overlay/schema";

import { createGhost } from "@ovr/drawing/hands/ghost/pass";
import { clearCast, updateCast } from "@ovr/drawing/hands/scene/cast";
import type { Cast } from "@ovr/drawing/hands/scene/cast";
import { paintFrame } from "@ovr/drawing/hands/scene/frame";
import type {
  HandAssets,
  HandPlacement,
  HandsStage,
  HandsStageEnvironment,
} from "@ovr/drawing/hands/scene/schema";
import { createSurfaces } from "@ovr/drawing/hands/scene/surfaces";
import type { Surfaces } from "@ovr/drawing/hands/scene/surfaces";
import { readDrawingPalette } from "@ovr/drawing/overlay/theme";
import type { DrawingPalette } from "@ovr/drawing/overlay/schema";

const FRAME_INTERVAL_IN_MILLISECONDS = 1000 / 30;

const FRAME_JITTER_IN_MILLISECONDS = 4;

type State = {
  environment: HandsStageEnvironment;
  surfaces: Surfaces;
  cast: Cast;
  palette: DrawingPalette;
  placements: readonly HandPlacement[];
  size: PixelSize;
  frameId: number | null;
  paintedAtInMilliseconds: number;
};

export type HandsStageRequest = {
  container: HTMLElement;
  environment: HandsStageEnvironment;
  assets: HandAssets;
};

export function createHandsStage(request: HandsStageRequest): HandsStage {
  const state = createState(request);
  const { document } = request.environment;
  const resume = (): void => scheduleFrame(state);

  document.addEventListener("visibilitychange", resume);

  return {
    show: (placements, size) => show(state, placements, size),
    dispose: () => {
      document.removeEventListener("visibilitychange", resume);
      dispose(state);
    },
  };
}

function createState(request: HandsStageRequest): State {
  const surfaces = createSurfaces(request.container, request.environment);

  try {
    return buildState(request, surfaces);
  } catch (error) {
    surfaces.dispose();
    throw error;
  }
}

function buildState(
  { container, environment, assets }: HandsStageRequest,
  surfaces: Surfaces,
): State {
  const palette = readDrawingPalette(container, getComputedStyle);

  return {
    environment,
    surfaces,
    cast: {
      assets,
      ghost: createGhost(),
      actors: new Map(),
      startedAt: new Map(),
      hands: new Scene(),
      occluders: new Scene(),
    },
    palette,
    placements: [],
    size: { width: 0, height: 0 },
    frameId: null,
    paintedAtInMilliseconds: 0,
  };
}

function show(state: State, placements: readonly HandPlacement[], size: PixelSize): void {
  if (size.width === 0 || size.height === 0) {
    return;
  }

  if (size.width !== state.size.width || size.height !== state.size.height) {
    state.size = size;
    state.surfaces.resize(size);
    state.cast.ghost.resize({
      width: Math.round(size.width * state.surfaces.ratio),
      height: Math.round(size.height * state.surfaces.ratio),
    });
    clearCast(state.cast);
  }

  state.placements = placements;
  updateCast({
    cast: state.cast,
    placements,
    picture: size,
    nowInMilliseconds: state.environment.readTimeInMilliseconds(),
  });
  scheduleFrame(state);
}

function scheduleFrame(state: State): void {
  state.frameId ??= requestAnimationFrame(() => runFrame(state));
}

function runFrame(state: State): void {
  state.frameId = null;

  if (state.environment.document.hidden || state.placements.length === 0) {
    return;
  }

  const now = state.environment.readTimeInMilliseconds();
  const elapsed = now - state.paintedAtInMilliseconds;

  if (elapsed >= FRAME_INTERVAL_IN_MILLISECONDS - FRAME_JITTER_IN_MILLISECONDS) {
    state.paintedAtInMilliseconds = now;
    paintFrame({
      cast: state.cast,
      surfaces: state.surfaces,
      palette: state.palette,
      placements: state.placements,
      size: state.size,
      nowInMilliseconds: now,
      isStill: state.environment.reducedMotion.matches,
    });
  }

  scheduleFrame(state);
}

function dispose(state: State): void {
  if (state.frameId !== null) {
    cancelAnimationFrame(state.frameId);
    state.frameId = null;
  }

  state.placements = [];
  clearCast(state.cast);
  state.cast.ghost.dispose();
  state.surfaces.dispose();
}
