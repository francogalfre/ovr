import { MAXIMUM_STEP_THING_COUNT } from "@ovr/contracts/guide/limits";
import { GuideSchema } from "@ovr/contracts/guide/schema";
import type { Guide } from "@ovr/contracts/guide/schema";
import { PHOTO_GUIDE_ID, PHOTO_GUIDE_VERSION } from "@ovr/live/photo/limits";
import type { ModelPhoto, ModelPhotoItem, ModelPhotoStep, PhotoKind } from "@ovr/live/photo/schema";

const LISTS_BY_KIND = {
  manual: { category: "assembly", list: "parts" },
  recipe: { category: "recipe", list: "ingredients" },
  things: { category: "general", list: "objects" },
} as const;

export function buildPhotoGuide(photo: ModelPhoto, kind: PhotoKind, language: string): Guide {
  const { category, list } = LISTS_BY_KIND[kind];
  const items = photo.items.map(buildPart);

  return GuideSchema.parse({
    id: PHOTO_GUIDE_ID,
    version: PHOTO_GUIDE_VERSION,
    title: photo.title,
    language,
    category: items.length === 0 ? "general" : category,
    ...(items.length > 0 && { [list]: items }),
    steps: photo.steps.map((step, index) => buildStep(step, index, items.length)),
  });
}

function buildPart({ name, count, emoji, confidence }: ModelPhotoItem, index: number) {
  return {
    id: buildItemId(index + 1),
    label: name,
    count,
    ...(emoji !== "" && { emoji }),
    ...(confidence === "low" && { confidence }),
  };
}

function buildStep(
  { say, success, items, confidence }: ModelPhotoStep,
  index: number,
  itemCount: number,
) {
  const positions = items.filter((position) => position >= 1 && position <= itemCount);

  return {
    id: `step-${index + 1}`,
    say,
    success: success === "" ? say : success,
    parts: [...new Set(positions)].slice(0, MAXIMUM_STEP_THING_COUNT).map(buildItemId),
    errors: [],
    ...(confidence === "low" && { confidence }),
  };
}

function buildItemId(position: number): string {
  return `item-${position}`;
}
