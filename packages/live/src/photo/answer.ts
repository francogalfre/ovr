import {
  MAXIMUM_SAY_WORDS,
  MAXIMUM_TASK_SAY_LENGTH,
  MAXIMUM_TASK_STEP_COUNT,
} from "@ovr/contracts/guide/limits";
import { buildPhotoGuide } from "@ovr/live/photo/guide";
import {
  MAXIMUM_PHOTO_ITEM_COUNT,
  MAXIMUM_PHOTO_NAME_LENGTH,
  MAXIMUM_UNCLEAR_STEP_SHARE,
} from "@ovr/live/photo/limits";
import {
  LONG_TEXT_REFUSAL,
  refuseUnreadable,
  TOO_MANY_ITEMS_REFUSAL,
  TOO_MANY_STEPS_REFUSAL,
  UNSUPPORTED_REFUSAL,
} from "@ovr/live/photo/refusal";
import { ModelPhotoSchema } from "@ovr/live/photo/schema";
import type { ModelPhoto, PhotoReading, PhotoRefusal } from "@ovr/live/photo/schema";

const UNTITLED = "Task";

export function parsePhotoAnswer(answerText: string, language: string): PhotoReading {
  const photo = readModelPhoto(answerText);
  const { kind, problem } = photo;

  if (kind === "other") {
    return problem === "none" ? UNSUPPORTED_REFUSAL : refuseUnreadable(problem);
  }

  const refusal = findRefusal(photo);

  if (refusal !== null) {
    return refusal;
  }

  const titled = { ...photo, title: photo.title === "" ? UNTITLED : photo.title };
  const guide = buildPhotoGuide(titled, kind, language);

  return { outcome: "guide", kind, isGrouped: photo.grouped, guide };
}

function readModelPhoto(answerText: string): ModelPhoto {
  try {
    return ModelPhotoSchema.parse(JSON.parse(answerText));
  } catch {
    throw new Error("Photo answer is malformed");
  }
}

function findRefusal({ items, steps, problem }: ModelPhoto): PhotoRefusal | null {
  const unclearStepCount = steps.filter((step) => step.confidence === "low").length;

  if (steps.length === 0 || unclearStepCount > steps.length * MAXIMUM_UNCLEAR_STEP_SHARE) {
    return refuseUnreadable(problem);
  }

  if (steps.length > MAXIMUM_TASK_STEP_COUNT) {
    return TOO_MANY_STEPS_REFUSAL;
  }

  if (items.length > MAXIMUM_PHOTO_ITEM_COUNT) {
    return TOO_MANY_ITEMS_REFUSAL;
  }

  const hasLongText =
    steps.some((step) => isTooLongToSay(step.say)) ||
    items.some((item) => item.name.length > MAXIMUM_PHOTO_NAME_LENGTH);

  return hasLongText ? LONG_TEXT_REFUSAL : null;
}

function isTooLongToSay(say: string): boolean {
  return say.length > MAXIMUM_TASK_SAY_LENGTH || say.split(" ").length > MAXIMUM_SAY_WORDS;
}
