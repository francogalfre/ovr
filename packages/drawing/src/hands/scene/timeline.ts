// When each hand of one show plays: both at once, or one after the other.
import type { Actor } from "@ovr/drawing/hands/scene/schema";

export type Beat = { localSeconds: number; isShown: boolean };

export function readBeat(actor: Actor, show: readonly Actor[], elapsedSeconds: number): Beat {
  if (actor.entry.order === "together") {
    return { localSeconds: elapsedSeconds, isShown: true };
  }

  const ordered = show.toSorted((first, second) => first.entry.index - second.entry.index);
  const total = ordered.reduce((sum, { motion }) => sum + motion.seconds, 0);
  const before = ordered
    .slice(0, ordered.indexOf(actor))
    .reduce((sum, { motion }) => sum + motion.seconds, 0);
  const localSeconds = (elapsedSeconds % total) - before;

  return { localSeconds, isShown: localSeconds >= 0 && localSeconds < actor.motion.seconds };
}
