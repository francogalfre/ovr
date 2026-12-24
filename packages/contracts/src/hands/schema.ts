import { z } from "zod";

import { MOVEMENT_DEFAULTS } from "@ovr/contracts/hands/defaults";
import {
  DIRECTIONS,
  FACINGS,
  GRIPS,
  HAND_ORDERS,
  HAND_SIDES,
  MAXIMUM_HAND_COUNT,
  MAXIMUM_HAND_DISTANCE,
  MAXIMUM_HAND_TARGET_IN_CENTIMETERS,
  MAXIMUM_HAND_TARGET_LENGTH,
  MAXIMUM_HAND_TURN_COUNT,
  MINIMUM_HAND_DISTANCE,
  MINIMUM_HAND_TARGET_IN_CENTIMETERS,
  MINIMUM_HAND_TURN_COUNT,
  MOVEMENTS,
} from "@ovr/contracts/hands/limits";
import {
  createClampedNumberSchema,
  createTruncatedTextSchema,
} from "@ovr/contracts/overlay/bounds";

export type HandSide = (typeof HAND_SIDES)[number];

export type Grip = (typeof GRIPS)[number];

export type Movement = (typeof MOVEMENTS)[number];

export type Direction = (typeof DIRECTIONS)[number];

export type Facing = (typeof FACINGS)[number];

export type HandOrder = (typeof HAND_ORDERS)[number];

export type MovementDefaults = {
  grip: Grip;
  directions: readonly [Direction, ...Direction[]];
  turns: number;
  distance: number;
  facing: Facing;
  centimeters: number;
};

export type HandAction = {
  hand: HandSide;
  target: string;
  movement: Movement;
  grip: Grip;
  direction: Direction;
  turns: number;
  distance: number;
  facing: Facing;
  centimeters: number;
};

function createOptionalNumber(minimum: number, maximum: number) {
  return createClampedNumberSchema(minimum, maximum).optional().catch(undefined);
}

const requestedHandSchema = z.object({
  hand: z.enum(HAND_SIDES).optional().catch(undefined),
  target: createTruncatedTextSchema(MAXIMUM_HAND_TARGET_LENGTH),
  movement: z.enum(MOVEMENTS),
  grip: z.enum(GRIPS).optional().catch(undefined),
  direction: z.enum(DIRECTIONS).optional().catch(undefined),
  turns: createOptionalNumber(MINIMUM_HAND_TURN_COUNT, MAXIMUM_HAND_TURN_COUNT),
  distance: createOptionalNumber(MINIMUM_HAND_DISTANCE, MAXIMUM_HAND_DISTANCE),
  facing: z.enum(FACINGS).optional().catch(undefined),
  centimeters: createOptionalNumber(
    MINIMUM_HAND_TARGET_IN_CENTIMETERS,
    MAXIMUM_HAND_TARGET_IN_CENTIMETERS,
  ),
});

type RequestedHand = z.infer<typeof requestedHandSchema>;

export const HandsArgumentsSchema = z
  .object({
    hands: z
      .array(requestedHandSchema.nullable().catch(null))
      .transform((hands) => hands.filter((hand) => hand !== null).slice(0, MAXIMUM_HAND_COUNT))
      .refine((hands) => hands.length > 0, "No hand is usable"),
    order: z.enum(HAND_ORDERS).default("together").catch("together"),
  })
  .transform(({ hands, order }) => ({ hands: completeHands(hands, order), order }));

export type HandsArguments = z.infer<typeof HandsArgumentsSchema>;

function completeHands(requested: readonly RequestedHand[], order: HandOrder): HandAction[] {
  const [first] = requested;
  const leading = first?.hand ?? "right";
  const other = leading === "left" ? "right" : "left";
  const second = order === "sequence" ? leading : other;

  return requested.map((hand, index) => completeHand(hand, index === 0 ? "right" : second));
}

function completeHand(requested: RequestedHand, fallbackSide: HandSide): HandAction {
  const defaults = MOVEMENT_DEFAULTS[requested.movement];
  const direction = defaults.directions.find((known) => known === requested.direction);

  return {
    hand: requested.hand ?? fallbackSide,
    target: requested.target,
    movement: requested.movement,
    grip: requested.grip ?? defaults.grip,
    direction: direction ?? defaults.directions[0],
    turns: Math.round(requested.turns ?? defaults.turns),
    distance: requested.distance ?? defaults.distance,
    facing: requested.facing ?? defaults.facing,
    centimeters: requested.centimeters ?? defaults.centimeters,
  };
}
