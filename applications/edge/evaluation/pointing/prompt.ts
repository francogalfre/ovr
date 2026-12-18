import type { PromptVariantId } from "@evaluation/pointing/schema";

export const PROMPT_VARIANTS: readonly PromptVariantId[] = ["direct", "detailed"];

const COORDINATE_INSTRUCTIONS =
  "Use coordinates normalized from 0 to 1000 with [0, 0] at the top left and [1000, 1000] at the bottom right.";

function formatLabelList(labels: string[]): string {
  return labels.map((label) => `- ${label}`).join("\n");
}

function buildDirectPrompt(labels: string[]): string {
  return `Find each requested object in the image. ${COORDINATE_INSTRUCTIONS} Return a JSON array with one entry per visible requested object. Each entry has label, point as [y, x], and box as [ymin, xmin, ymax, xmax] around the whole object. Use exactly these labels:\n${formatLabelList(labels)}`;
}

function buildDetailedPrompt(labels: string[]): string {
  return `Inspect the image carefully before answering. ${COORDINATE_INSTRUCTIONS} For every object named in the list, find it in the image and return a JSON array. Place point as [y, x] on the object itself, not the image center or a nearby object. Draw box as [ymin, xmin, ymax, xmax] tightly around the whole object. Skip any label you cannot see. Use exactly these labels:\n${formatLabelList(labels)}`;
}

export function buildEvaluationPrompt(variant: PromptVariantId, labels: string[]): string {
  if (variant === "direct") {
    return buildDirectPrompt(labels);
  }

  return buildDetailedPrompt(labels);
}
