// Reduced motion shows three still poses, start, middle and end of the movement, fading between them.
import type { Motion } from "@ovr/drawing/hands/motion/build";

const SHOWN_SECONDS = 2.2;

const CROSSFADE_SECONDS = 0.4;

const POSE_SHARES = [0, 0.5, 0.999];

export type Still = { time: number; opacity: number };

export function pickStill(elapsedSeconds: number, motion: Motion): Still {
  const cycle = elapsedSeconds % (SHOWN_SECONDS * POSE_SHARES.length);
  const share = POSE_SHARES[Math.floor(cycle / SHOWN_SECONDS)] ?? 0;
  const local = cycle % SHOWN_SECONDS;
  const opacity = Math.min(
    1,
    local / CROSSFADE_SECONDS,
    (SHOWN_SECONDS - local) / CROSSFADE_SECONDS,
  );

  return { time: motion.actStart + motion.actSeconds * share, opacity };
}
