// Paints one frame: where every hand is in its loop, on top of where its thing is now.
import { pickStill } from "@ovr/drawing/hands/motion/still";
import { placeActor, poseActor, showActor } from "@ovr/drawing/hands/scene/actor";
import { paintCue } from "@ovr/drawing/hands/scene/cue";
import type { FrameRequest, HandPlacement, Posed } from "@ovr/drawing/hands/scene/schema";
import { readBeat } from "@ovr/drawing/hands/scene/timeline";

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
