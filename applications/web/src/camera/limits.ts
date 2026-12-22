export const IDEAL_FRAME_WIDTH_IN_PIXELS = 1920;
export const IDEAL_FRAME_HEIGHT_IN_PIXELS = 1080;

export const PERMISSION_DENIED_ERROR_NAME = "NotAllowedError";
export const DEVICE_MISSING_ERROR_NAME = "NotFoundError";

export const SWITCH_FAILURE_NOTICE_IN_MILLISECONDS = 5000;

export const SHORT_LIVED_TRACK_IN_MILLISECONDS = 3000;

export const TOUCH_DEVICE_QUERY = "(pointer: coarse)";

export const CAMERA_IDLE_SECONDS = 120;
export const CAMERA_IDLE_IN_MILLISECONDS = CAMERA_IDLE_SECONDS * 1000;

export const MAXIMUM_JPEG_SIZE_IN_BYTES = 300 * 1024;

export const JPEG_MIME_TYPE = "image/jpeg";
export const JPEG_QUALITY_STEPS = [0.9, 0.8, 0.7, 0.6, 0.5, 0.4, 0.3, 0.2] as const;
export const JPEG_DOWNSCALE_FACTOR = 0.8;

export const MINIMUM_CAPTURE_WIDTH_IN_PIXELS = 1;
