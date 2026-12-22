import {
  COORDINATE_MAXIMUM,
  COORDINATE_MINIMUM,
  MAXIMUM_OUTLINE_POINT_COUNT,
  MINIMUM_OUTLINE_POINT_COUNT,
} from "@ovr/contracts/point/limits";

const COORDINATE_INSTRUCTIONS = `Use normalized coordinates from ${COORDINATE_MINIMUM} to ${COORDINATE_MAXIMUM}, where [${COORDINATE_MINIMUM}, ${COORDINATE_MINIMUM}] is the top left corner and [${COORDINATE_MAXIMUM}, ${COORDINATE_MAXIMUM}] is the bottom right corner. Return point as [y, x] on the object, box as [ymin, xmin, ymax, xmax] around the whole object, and confidence from 0 to 1.`;

function formatLabelList(labels: string[]): string {
  return labels.map((label) => `- ${label}`).join("\n");
}

const OUTLINE_INSTRUCTIONS = `For the labels listed below also return outline: ${MINIMUM_OUTLINE_POINT_COUNT} to ${MAXIMUM_OUTLINE_POINT_COUNT} [y, x] points on the visible edge of the object, in order around it, without crossing. Return an empty outline for every other label:`;

export function buildPointPrompt(labels: string[], outlineLabels: string[] = []): string {
  const prompt = `Find each requested object in the image. ${COORDINATE_INSTRUCTIONS} Only include visible objects and use exactly these labels:\n${formatLabelList(labels)}`;

  if (outlineLabels.length === 0) {
    return prompt;
  }

  return `${prompt}\n${OUTLINE_INSTRUCTIONS}\n${formatLabelList(outlineLabels)}`;
}

export function buildScenePrompt(): string {
  return `List every visible object in the image. ${COORDINATE_INSTRUCTIONS} Give each object a short label.`;
}
