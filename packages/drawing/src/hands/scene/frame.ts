// Paints one frame: where every hand is in its loop, on top of where its thing is now.
import type { PixelSize } from "@ovr/contracts/overlay/schema";

import { pickStill } from "@ovr/drawing/hands/motion/still";
import { placeActor, poseActor, showActor } from "@ovr/drawing/hands/scene/actor";
import type { Cast } from "@ovr/drawing/hands/scene/cast";
import { paintCue } from "@ovr/drawing/hands/scene/cue";
import type { Actor, HandPlacement } from "@ovr/drawing/hands/scene/schema";
import type { Surfaces } from "@ovr/drawing/hands/scene/surfaces";
import { readBeat } from "@ovr/drawing/hands/scene/timeline";
import type { DrawingPalette } from "@ovr/drawing/overlay/schema";

export type FrameRequest = {
  cast: Cast;
  surfaces: Surfaces;
  palette: DrawingPalette;
  placements: readonly HandPlacement[];
  size: PixelSize;
  nowInMilliseconds: number;
  isStill: boolean;
};

type Posed = {
  actor: Actor;
  opacity: number;
  lift: number;
  scale: number;
  tap: number | null;
};

export function paintFrame(request: FrameRequest): void {
  const { cast, surfaces, size } = request;
  const posed = request.placements.flatMap((placement) => poseOne(request, placement));
  const [first] = posed;

  surfaces.flat.clearRect(0, 0, size.width, size.height);
  cast.ghost.render(surfaces.renderer, {
    camera: surfaces.camera,
    hands: cast.hands,
    occluders: cast.occluders,
    pixelsPerMeter: first?.scale ?? 1,
    lift: Math.min(1, ...posed.map(({ lift }) => lift)),
  });

  for (const { actor, opacity, tap } of posed) {
    paintCue({
      surface: surfaces.flat,
      palette: request.palette,
      camera: surfaces.camera,
      size,
      actor,
      opacity,
      tap,
    });
  }
}

function poseOne(request: FrameRequest, placement: HandPlacement): Posed[] {
  const { cast } = request;
  const actor = cast.actors.get(placement.id);

  if (actor === undefined) {
    return [];
  }

  const show = [...cast.actors.values()].filter(({ entry }) => entry.showId === placement.showId);
  const startedAt = cast.startedAt.get(placement.showId) ?? request.nowInMilliseconds;
  const elapsed = Math.max(0, request.nowInMilliseconds - startedAt) / 1000;
  const beat = readBeat(actor, show, elapsed);

  showActor(actor, beat.isShown);

  if (!beat.isShown) {
    return [];
  }

  const still = request.isStill ? pickStill(elapsed, actor.motion) : null;
  const state = actor.motion.at(still?.time ?? beat.localSeconds);
  const opacity = (still?.opacity ?? state.opacity) * placement.opacity;
  const scale = placeActor(actor, placement, request.size.height);

  poseActor(actor, state, opacity);

  return [{ actor, opacity, scale, lift: state.lift, tap: state.tap }];
}
