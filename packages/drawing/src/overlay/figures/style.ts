import type { FigureColor, FigureTextSize, FigureWidth } from "@ovr/contracts/overlay/figures";

import { FIGURE_STROKE_IN_PIXELS } from "@ovr/drawing/overlay/limits";
import type { DrawingPalette } from "@ovr/drawing/overlay/schema";

const THIN_STROKE_WIDTH_IN_PIXELS = 1.5;
const THICK_STROKE_WIDTH_IN_PIXELS = 4;
const SMALL_FONT_SIZE_IN_PIXELS = 16;
const MEDIUM_FONT_SIZE_IN_PIXELS = 22;
const LARGE_FONT_SIZE_IN_PIXELS = 30;
const FIGURE_FONT_WEIGHT = 600;

const STROKE_WIDTH_IN_PIXELS = {
  thin: THIN_STROKE_WIDTH_IN_PIXELS,
  medium: FIGURE_STROKE_IN_PIXELS,
  thick: THICK_STROKE_WIDTH_IN_PIXELS,
} satisfies Record<FigureWidth, number>;

const TEXT_FONT_SIZE_IN_PIXELS = {
  small: SMALL_FONT_SIZE_IN_PIXELS,
  medium: MEDIUM_FONT_SIZE_IN_PIXELS,
  large: LARGE_FONT_SIZE_IN_PIXELS,
} satisfies Record<FigureTextSize, number>;

export function selectFigureColor(color: FigureColor, palette: DrawingPalette): string {
  return palette[color];
}

export function selectFigureStrokeWidth(width: FigureWidth): number {
  return STROKE_WIDTH_IN_PIXELS[width];
}

export function selectFigureFont(size: FigureTextSize): string {
  return `${FIGURE_FONT_WEIGHT} ${TEXT_FONT_SIZE_IN_PIXELS[size]}px "Geist Variable", ui-sans-serif, system-ui, sans-serif`;
}
