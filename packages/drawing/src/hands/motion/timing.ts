import type { HandAction, Movement } from "@ovr/contracts/hands/schema";

export const APPROACH_SECONDS = 0.95;

export const CLOSE_SECONDS = 0.5;

export const RELEASE_SECONDS = 0.4;

export const RETREAT_SECONDS = 0.55;

export const REST_SECONDS = 0.35;

export const FADE_SECONDS = 0.2;

export const STROKE_SECONDS = 0.95;

export const RETURN_SECONDS = 0.75;

export const PRESS_SECONDS = 1.35;

const STIR_SECONDS = 1.15;

const SAW_SECONDS = 0.9;

const HOLD_SECONDS = 2.4;

const TRAVEL_SECONDS = 2.1;

function measureTurning({ turns }: HandAction): number {
  return turns * STROKE_SECONDS + (turns - 1) * RETURN_SECONDS + 0.2;
}

const SECONDS = {
  press: ({ turns }) => turns * PRESS_SECONDS,
  turn: measureTurning,
  screw: measureTurning,
  stir: ({ turns }) => turns * STIR_SECONDS,
  cut: ({ turns }) => turns * SAW_SECONDS + 0.4,
  hold: () => HOLD_SECONDS,
  open: () => HOLD_SECONDS,
  insert: () => TRAVEL_SECONDS,
  push: () => TRAVEL_SECONDS,
  pull: () => TRAVEL_SECONDS,
  slide: () => TRAVEL_SECONDS,
  lift: () => TRAVEL_SECONDS,
  place: () => TRAVEL_SECONDS,
} satisfies Record<Movement, (action: HandAction) => number>;

export function measureActSeconds(action: HandAction): number {
  return SECONDS[action.movement](action);
}
