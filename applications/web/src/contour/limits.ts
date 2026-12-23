export const OUTLINE_DEADLINE_IN_MILLISECONDS = 1500;

export const MAXIMUM_WORKING_SIDE_IN_PIXELS = 200;

export const MAXIMUM_UPSCALE = 3;

export const CROP_MARGIN_RATIO = 0.3;

export const BOX_SLACK_RATIO = 0.03;

export const POINT_RADIUS_RATIO = 0.08;

export const MINIMUM_POINT_RADIUS_IN_PIXELS = 2;

export const SMOOTHNESS_WEIGHT = 5;

export const CERTAIN_CAPACITY = 10_000;

export const COMPONENT_COUNT = 5;

export const CLUSTER_ROUNDS = 8;

export const COLOR_VARIANCE_FLOOR = 8;

export const MINIMUM_LIKELIHOOD = 1e-30;

export const MINIMUM_RESIDUAL_CAPACITY = 1e-6;

export const MINIMUM_MAIN_PIECE_SHARE = 0.75;

export const MINIMUM_BOX_SPAN_RATIO = 0.7;

export const MINIMUM_BOX_FILL_RATIO = 0.15;

export const CLOSING_RADIUS_IN_PIXELS = 2;

export const OPENING_RADIUS_IN_PIXELS = 1;

export const MINIMUM_EDGE_CONTRAST = 25;

export const EDGE_REACHES_IN_PIXELS = [2, 3] as const;

export const SIMPLIFY_TOLERANCE_IN_PIXELS = 1;

export const SIMPLIFY_TOLERANCE_GROWTH = 1.4;

export const SIMPLIFY_ATTEMPT_COUNT = 10;

export const MODEL_PRIOR_WEIGHT = 0.5;

export const MINIMUM_MODEL_PROBABILITY = 0.02;

export const MAXIMUM_MODEL_PROBABILITY = 0.98;

export const MAXIMUM_MODEL_SIDE_IN_PIXELS = 512;

export const TRIMAP_BAND_RATIO = 0.06;

export const MINIMUM_BAND_IN_PIXELS = 2;

export const MODEL_PATH = "/segmentation/magic_touch.tflite";

export const SLOWEST_MODEL_IN_MILLISECONDS = 700;

export const MINIMUM_RECUT_GAIN_RATIO = 0.02;

export const CORRECTION_VIEW_WIDTH_IN_PIXELS = 64;

export const CORRECTION_SAMPLE_INTERVAL_IN_MILLISECONDS = 150;

export const CORRECTION_STEADY_IN_MILLISECONDS = 600;

export const CORRECTION_MOTION_THRESHOLD = 2;

export const MAXIMUM_CORRECTION_ATTEMPT_COUNT = 3;

export const MINIMUM_CORRECTION_SIDE = 20;
