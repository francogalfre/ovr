import {
  JPEG_DOWNSCALE_FACTOR,
  JPEG_MIME_TYPE,
  JPEG_QUALITY_STEPS,
  MAXIMUM_JPEG_SIZE_IN_BYTES,
  MINIMUM_CAPTURE_WIDTH_IN_PIXELS,
} from "@/camera/limits";
import type { CameraCanvas, CameraCaptureEnvironment, CameraDimensions } from "@/camera/schema";

const CAPTURE_WIDTH_TOO_SMALL_MESSAGE = "The capture width must be at least one pixel.";
const JPEG_CONTEXT_UNAVAILABLE_MESSAGE = "The canvas cannot draw the camera frame.";
const JPEG_ENCODING_FAILED_MESSAGE = "The camera frame could not be encoded.";
const JPEG_SIZE_EXCEEDED_MESSAGE = "The camera frame is larger than 300 KB.";

export async function capture(
  widthInPixels: number,
  environment: CameraCaptureEnvironment,
): Promise<Blob> {
  if (widthInPixels < MINIMUM_CAPTURE_WIDTH_IN_PIXELS) {
    throw new RangeError(CAPTURE_WIDTH_TOO_SMALL_MESSAGE);
  }

  const bitmap = await environment.createBitmap();

  try {
    const dimensions = calculateCaptureDimensions(bitmap.width, bitmap.height, widthInPixels);

    return await encodeBitmapWithinSizeLimit(bitmap, dimensions, environment);
  } finally {
    bitmap.close();
  }
}

function calculateCaptureDimensions(
  sourceWidthInPixels: number,
  sourceHeightInPixels: number,
  maximumWidthInPixels: number,
): CameraDimensions {
  const widthInPixels = Math.min(sourceWidthInPixels, maximumWidthInPixels);
  const heightInPixels = Math.max(
    MINIMUM_CAPTURE_WIDTH_IN_PIXELS,
    Math.round((sourceHeightInPixels * widthInPixels) / sourceWidthInPixels),
  );

  return { widthInPixels, heightInPixels };
}

function drawBitmapOnCanvas(
  bitmap: ImageBitmap,
  dimensions: CameraDimensions,
  createCanvas: () => CameraCanvas,
): CameraCanvas {
  const canvas = createCanvas();
  canvas.width = dimensions.widthInPixels;
  canvas.height = dimensions.heightInPixels;

  const context = canvas.getContext("2d");

  if (context === null) {
    throw new Error(JPEG_CONTEXT_UNAVAILABLE_MESSAGE);
  }

  context.drawImage(bitmap, 0, 0, dimensions.widthInPixels, dimensions.heightInPixels);

  return canvas;
}

function encodeCanvasAsJpeg(canvas: CameraCanvas, jpegQuality: number): Promise<Blob> {
  return new Promise((resolve, reject) => {
    canvas.toBlob(
      (blob) => {
        if (blob === null) {
          reject(new Error(JPEG_ENCODING_FAILED_MESSAGE));
          return;
        }

        resolve(blob);
      },
      JPEG_MIME_TYPE,
      jpegQuality,
    );
  });
}

async function encodeCanvasAtQualities(
  canvas: CameraCanvas,
  qualityIndex: number = 0,
): Promise<Blob | undefined> {
  const jpegQuality = JPEG_QUALITY_STEPS[qualityIndex];

  if (jpegQuality === undefined) {
    return undefined;
  }

  const blob = await encodeCanvasAsJpeg(canvas, jpegQuality);

  if (blob.size < MAXIMUM_JPEG_SIZE_IN_BYTES) {
    return blob;
  }

  return encodeCanvasAtQualities(canvas, qualityIndex + 1);
}

function shrinkDimensions(dimensions: CameraDimensions): CameraDimensions {
  return {
    widthInPixels: Math.max(
      MINIMUM_CAPTURE_WIDTH_IN_PIXELS,
      Math.floor(dimensions.widthInPixels * JPEG_DOWNSCALE_FACTOR),
    ),
    heightInPixels: Math.max(
      MINIMUM_CAPTURE_WIDTH_IN_PIXELS,
      Math.floor(dimensions.heightInPixels * JPEG_DOWNSCALE_FACTOR),
    ),
  };
}

async function encodeBitmapWithinSizeLimit(
  bitmap: ImageBitmap,
  dimensions: CameraDimensions,
  environment: CameraCaptureEnvironment,
): Promise<Blob> {
  const canvas = drawBitmapOnCanvas(bitmap, dimensions, environment.createCanvas);
  const blob = await encodeCanvasAtQualities(canvas);

  if (blob !== undefined) {
    return blob;
  }

  if (
    dimensions.widthInPixels <= MINIMUM_CAPTURE_WIDTH_IN_PIXELS &&
    dimensions.heightInPixels <= MINIMUM_CAPTURE_WIDTH_IN_PIXELS
  ) {
    throw new Error(JPEG_SIZE_EXCEEDED_MESSAGE);
  }

  return encodeBitmapWithinSizeLimit(bitmap, shrinkDimensions(dimensions), environment);
}
