export const HAND_SIDES = ["left", "right"] as const;

export const GRIPS = ["point", "pinch", "tripod", "wrap", "power", "hook", "flat"] as const;

export const MOVEMENTS = [
  "press",
  "turn",
  "screw",
  "insert",
  "push",
  "pull",
  "slide",
  "stir",
  "hold",
  "cut",
  "lift",
  "place",
  "open",
] as const;

export const DIRECTIONS = [
  "clockwise",
  "counterclockwise",
  "in",
  "out",
  "up",
  "down",
  "left",
  "right",
] as const;

export const FACINGS = ["viewer", "up"] as const;

export const HAND_ORDERS = ["together", "sequence"] as const;

export const MAXIMUM_HAND_COUNT = 2;

export const MAXIMUM_HAND_TARGET_LENGTH = 80;

export const MINIMUM_HAND_TURN_COUNT = 1;

export const MAXIMUM_HAND_TURN_COUNT = 3;

export const MINIMUM_HAND_DISTANCE = 0.2;

export const MAXIMUM_HAND_DISTANCE = 3;

export const MINIMUM_HAND_TARGET_IN_CENTIMETERS = 0.3;

export const MAXIMUM_HAND_TARGET_IN_CENTIMETERS = 60;
