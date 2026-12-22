import { MAXIMUM_SAY_WORDS, MAXIMUM_TASK_STEP_COUNT } from "@ovr/contracts/guide/limits";
import { MAXIMUM_PHOTO_ITEM_COUNT } from "@ovr/live/photo/limits";
import type { ModelPhoto, PhotoRefusal } from "@ovr/live/photo/schema";

const PROBLEM_ADVICE = {
  none: "Ask the user to hold it closer, flat and well lit, then try again.",
  far: "Ask the user to bring it closer, so it fills the picture.",
  dark: "Ask the user for more light.",
  blurred: "Ask the user to hold it still for a moment.",
  angled: "Ask the user to hold it flat, facing the camera.",
  glare: "Ask the user to tilt it away from the reflection.",
  cut: "Ask the user to fit the whole of it in the picture.",
} as const satisfies Record<ModelPhoto["problem"], string>;

export const UNSUPPORTED_REFUSAL = buildRefusal(
  "this is not a manual page, a recipe or things to use",
  "Ask the user to show the page, the recipe or the things.",
);

export const TOO_MANY_STEPS_REFUSAL = buildRefusal(
  `there are more than ${MAXIMUM_TASK_STEP_COUNT} steps`,
  "Ask the user to show one section of it at a time.",
);

export const TOO_MANY_ITEMS_REFUSAL = buildRefusal(
  `there are more than ${MAXIMUM_PHOTO_ITEM_COUNT} parts`,
  "Ask the user to show one section of it at a time.",
);

export const LONG_TEXT_REFUSAL = buildRefusal(
  `a step is over ${MAXIMUM_SAY_WORDS} words or a name is too long to say`,
  "Try once more, or ask the user to show a smaller part.",
);

export function refuseUnreadable(problem: ModelPhoto["problem"]): PhotoRefusal {
  return buildRefusal("too little can be read", PROBLEM_ADVICE[problem]);
}

export function buildRefusal(reason: string, advice: string): PhotoRefusal {
  return { outcome: "refused", reason, advice };
}
