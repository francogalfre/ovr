export const MARK_INK_ORDER = ["white", "yellow", "blue", "green", "pink", "orange"] as const;

export const RING_RADIUS_IN_PIXELS = 34;

export const MARK_STROKE_IN_PIXELS = 1.75;

export const FIGURE_STROKE_IN_PIXELS = 2.5;

export const OUTLINE_WIDTH_IN_PIXELS = 0.75;

export const ARROW_HEAD_LENGTH_IN_PIXELS = 13;

export const ARROW_HEAD_ANGLE_IN_RADIANS = Math.PI / 7;

export const ARROW_HEAD_PROGRESS_START = 0.72;

export const ARROW_CURVE_OFFSET_RATIO = 0.18;

export const ARROW_CURVE_MINIMUM_OFFSET_IN_PIXELS = 10;

export const ARROW_CURVE_MAXIMUM_OFFSET_IN_PIXELS = 72;

export const BOX_CORNER_RADIUS_IN_PIXELS = 12;

export const BOX_BRACKET_LENGTH_IN_PIXELS = 22;

export const LABEL_FONT_SIZE_IN_PIXELS = 15;

export const LABEL_FONT = `500 ${LABEL_FONT_SIZE_IN_PIXELS}px "Geist Variable", ui-sans-serif, system-ui, sans-serif`;

export const LABEL_PADDING_HORIZONTAL_IN_PIXELS = 9;

export const LABEL_HEIGHT_IN_PIXELS = 24;

export const LABEL_OFFSET_ABOVE_POINT_IN_PIXELS = 36;

export const LABEL_OFFSET_ABOVE_RING_IN_PIXELS =
  RING_RADIUS_IN_PIXELS + LABEL_HEIGHT_IN_PIXELS * 0.75;

export const OUTLINE_SAMPLE_SPACING_IN_PIXELS = 6;

export const OUTLINE_MINIMUM_SAMPLE_COUNT = 24;

export const OUTLINE_MAXIMUM_SAMPLE_COUNT = 160;

export const OUTLINE_SMOOTHING_PASS_COUNT = 8;

export const OUTLINE_GAP_IN_PIXELS = 3;

export const CANVAS_MARGIN_IN_PIXELS = 6;

export const SKETCH_DASH_LENGTH_IN_VIEW_UNITS = 300;

export const SKETCH_LABEL_GAP_IN_PIXELS = 6;

export const DRAWING_LIFETIME_IN_MILLISECONDS = 30_000;

export const DRAWING_DRAW_IN_IN_MILLISECONDS = 420;

export const DRAWING_FADE_OUT_IN_MILLISECONDS = 420;

export const DRAWING_LOST_FADE_OUT_IN_MILLISECONDS = 200;

export const DRAWING_ENTRANCE_INITIAL_SCALE = 0.94;

export const OUTLINE_MORPH_IN_MILLISECONDS = 300;

export const FREEFORM_TARGET = "freeform";
