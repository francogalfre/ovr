import { GEMINI_VIDEO_MIME_TYPE } from "@ovr/gemini/limits";
import {
  FRAME_DOWNSCALE_FACTOR,
  FRAME_MAX_WIDTH_IN_PIXELS,
  JPEG_DATA_URL_PREFIX_SEPARATOR,
  JPEG_QUALITY,
  MAXIMUM_FRAME_BASE64_LENGTH,
  MINIMUM_FRAME_WIDTH_IN_PIXELS,
} from "@ovr/gemini/video/limits";
import type { FrameSurface } from "@ovr/gemini/video/schema";

export function captureFrameWithinLimit(surface: FrameSurface): string | null {
  const { video } = surface;

  if (video.videoWidth === 0 || video.videoHeight === 0) {
    return null;
  }

  let width = Math.min(FRAME_MAX_WIDTH_IN_PIXELS, video.videoWidth);

  while (width >= MINIMUM_FRAME_WIDTH_IN_PIXELS) {
    const jpegBase64 = encodeFrame(surface, width);

    if (jpegBase64 === null || jpegBase64.length <= MAXIMUM_FRAME_BASE64_LENGTH) {
      return jpegBase64;
    }

    width = Math.floor(width * FRAME_DOWNSCALE_FACTOR);
  }

  return null;
}

function encodeFrame(surface: FrameSurface, width: number): string | null {
  const { video, canvas, context } = surface;
  const height = Math.round((width * video.videoHeight) / video.videoWidth);

  canvas.width = width;
  canvas.height = height;
  context.drawImage(video, 0, 0, width, height);

  const dataUrl = canvas.toDataURL(GEMINI_VIDEO_MIME_TYPE, JPEG_QUALITY);
  const separatorIndex = dataUrl.indexOf(JPEG_DATA_URL_PREFIX_SEPARATOR);

  return separatorIndex === -1 ? null : dataUrl.slice(separatorIndex + 1);
}
