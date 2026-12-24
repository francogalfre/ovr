import type { DiagramNode } from "@ovr/contracts/diagram/schema";

import { selectDetailFont, selectLabelFont } from "@ovr/drawing/diagram/font";
import {
  BOX_PADDING_HORIZONTAL_IN_PIXELS,
  BOX_PADDING_VERTICAL_IN_PIXELS,
  LINE_HEIGHT_RATIO,
  MINIMUM_BOX_WIDTH_IN_PIXELS,
} from "@ovr/drawing/diagram/limits";
import type {
  DiagramStyle,
  NodeContent,
  TextMeasure,
  WrapRequest,
} from "@ovr/drawing/diagram/schema";

export function wrapText({ text, font, widthInPixels, measure }: WrapRequest): string[] {
  const words = text.split(/\s+/u);

  if (words.length === 1 || measure(text, font) <= widthInPixels) {
    return [text];
  }

  const splits = words
    .slice(1)
    .map((_, index) => [words.slice(0, index + 1).join(" "), words.slice(index + 1).join(" ")]);
  const widest = (lines: readonly string[]): number =>
    Math.max(...lines.map((line) => measure(line, font)));

  return splits.reduce((best, lines) => (widest(lines) < widest(best) ? lines : best));
}

export function measureNode(
  node: DiagramNode,
  style: DiagramStyle,
  measure: TextMeasure,
): NodeContent {
  const labelFont = selectLabelFont(style.labelSizeInPixels);
  const detailFont = selectDetailFont(style.detailSizeInPixels);
  const widthInPixels = style.wrapWidthInPixels;
  const labelLines = wrapText({ text: node.label, font: labelFont, widthInPixels, measure });
  const detailLines =
    style.hasDetails && node.detail !== undefined
      ? wrapText({ text: node.detail, font: detailFont, widthInPixels, measure })
      : [];
  const textWidth = Math.max(
    ...labelLines.map((line) => measure(line, labelFont)),
    ...detailLines.map((line) => measure(line, detailFont)),
  );
  const textHeight =
    (labelLines.length * style.labelSizeInPixels + detailLines.length * style.detailSizeInPixels) *
    LINE_HEIGHT_RATIO;
  const size = {
    width: Math.max(
      Math.ceil(textWidth) + 2 * BOX_PADDING_HORIZONTAL_IN_PIXELS,
      MINIMUM_BOX_WIDTH_IN_PIXELS,
    ),
    height: Math.ceil(textHeight) + 2 * BOX_PADDING_VERTICAL_IN_PIXELS,
  };

  return { id: node.id, labelLines, detailLines, size };
}
