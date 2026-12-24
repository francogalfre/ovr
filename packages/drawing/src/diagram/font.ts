import {
  DETAIL_FONT_WEIGHT,
  DIAGRAM_FONT_FAMILY,
  LABEL_FONT_WEIGHT,
} from "@ovr/drawing/diagram/limits";

export function selectLabelFont(sizeInPixels: number): string {
  return `${LABEL_FONT_WEIGHT} ${sizeInPixels}px ${DIAGRAM_FONT_FAMILY}`;
}

export function selectDetailFont(sizeInPixels: number): string {
  return `${DETAIL_FONT_WEIGHT} ${sizeInPixels}px ${DIAGRAM_FONT_FAMILY}`;
}
