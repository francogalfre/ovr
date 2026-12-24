// Keeps one actor per placement, and the time each show started.
import type { Scene } from "three";

import type { PixelSize } from "@ovr/contracts/overlay/schema";

import type { Ghost } from "@ovr/drawing/hands/ghost/pass";
import { measureActSeconds } from "@ovr/drawing/hands/motion/timing";
import { buildActor, disposeActor } from "@ovr/drawing/hands/scene/actor";
import type { Actor, HandAssets, HandPlacement } from "@ovr/drawing/hands/scene/schema";

export type Cast = {
  actors: Map<string, Actor>;
  startedAt: Map<string, number>;
  hands: Scene;
  occluders: Scene;
  ghost: Ghost;
  assets: HandAssets;
};

export type Casting = {
  cast: Cast;
  placements: readonly HandPlacement[];
  picture: PixelSize;
  nowInMilliseconds: number;
};

export function updateCast(casting: Casting): void {
  const { cast, placements } = casting;
  const wanted = new Set(placements.map(({ id }) => id));

  for (const [id, actor] of cast.actors) {
    if (!wanted.has(id)) {
      cast.actors.delete(id);
      disposeActor(actor);
    }
  }

  for (const placement of placements) {
    if (!cast.actors.has(placement.id)) {
      addActor(casting, placement);
    }
  }
}

export function clearCast(cast: Cast): void {
  for (const actor of cast.actors.values()) {
    disposeActor(actor);
  }

  cast.actors.clear();
}

function addActor(casting: Casting, placement: HandPlacement): void {
  const { cast, placements, picture } = casting;
  const show = placements.filter(({ showId }) => showId === placement.showId);
  const partner = [...cast.actors.values()].find(({ entry }) => entry.showId === placement.showId);
  const atLeastSeconds =
    placement.order === "together"
      ? Math.max(...show.map(({ action }) => measureActSeconds(action)))
      : 0;
  const actor = buildActor({
    placement,
    picture,
    atLeastSeconds,
    pixelsPerMeter: partner?.pixelsPerMeter,
    asset: cast.assets[placement.action.hand],
    ghost: cast.ghost,
  });

  cast.actors.set(placement.id, actor);
  cast.hands.add(actor.anchor);
  cast.occluders.add(actor.shade);

  if (!cast.startedAt.has(placement.showId)) {
    cast.startedAt.set(placement.showId, casting.nowInMilliseconds);
  }
}
