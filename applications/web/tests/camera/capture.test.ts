import { describe, expect, test } from "bun:test";

import { capture } from "@/camera/capture";
import { MAXIMUM_JPEG_SIZE_IN_BYTES } from "@/camera/limits";
import type { CameraCaptureEnvironment } from "@/camera/schema";

import { createFakeCanvasFactory, createFakeImageBitmap } from "@tests/camera/media";
import type { FakeCameraCanvas } from "@tests/camera/media";

function createEncodedBlob(sizeInBytes: number): Blob {
  return new Blob([new Uint8Array(sizeInBytes)], { type: "image/jpeg" });
}

function createCaptureEnvironment(
  bitmap: ImageBitmap,
  createBlob: (canvas: FakeCameraCanvas, jpegQuality: number) => Blob | null,
) {
  const canvasFactory = createFakeCanvasFactory(createBlob);
  const environment: CameraCaptureEnvironment = {
    createBitmap: () => Promise.resolve(bitmap),
    createCanvas: canvasFactory.createCanvas,
  };

  return { canvasFactory, environment };
}

describe("capture", () => {
  test("captures a JPEG at the requested width without upscaling", async () => {
    const bitmap = createFakeImageBitmap(1920, 1080);
    const { canvasFactory, environment } = createCaptureEnvironment(bitmap, () =>
      createEncodedBlob(1024),
    );

    const blob = await capture(1280, environment);
    const [canvas] = canvasFactory.canvases;

    expect(canvas?.width).toBe(1280);
    expect(canvas?.height).toBe(720);
    expect(canvas?.draws).toHaveLength(1);
    expect(canvas?.draws[0]?.image).toBe(bitmap);
    expect(canvas?.requestedMimeTypes).toEqual(["image/jpeg"]);
    expect(blob.size).toBe(1024);
  });

  test("keeps the source dimensions when the requested width is larger", async () => {
    const bitmap = createFakeImageBitmap(640, 480);
    const { canvasFactory, environment } = createCaptureEnvironment(bitmap, () =>
      createEncodedBlob(1024),
    );

    await capture(1280, environment);
    const [canvas] = canvasFactory.canvases;

    expect(canvas?.width).toBe(640);
    expect(canvas?.height).toBe(480);
  });

  test("lowers the JPEG quality until the blob is under 300 KB", async () => {
    const bitmap = createFakeImageBitmap(1280, 720);
    const { canvasFactory, environment } = createCaptureEnvironment(bitmap, (_canvas, quality) => {
      if (quality > 0.7) {
        return createEncodedBlob(MAXIMUM_JPEG_SIZE_IN_BYTES + 1024);
      }

      return createEncodedBlob(MAXIMUM_JPEG_SIZE_IN_BYTES - 1024);
    });

    const blob = await capture(1280, environment);
    const [canvas] = canvasFactory.canvases;

    expect(blob.size).toBeLessThan(MAXIMUM_JPEG_SIZE_IN_BYTES);
    expect(canvas?.requestedQualities).toEqual([0.9, 0.8, 0.7]);
  });

  test("closes the bitmap after capturing", async () => {
    const bitmap = createFakeImageBitmap(1280, 720);
    const { environment } = createCaptureEnvironment(bitmap, () => createEncodedBlob(1024));

    await capture(1280, environment);

    expect(bitmap.isClosed).toBe(true);
  });

  test("rejects when the requested width is not positive", async () => {
    const bitmap = createFakeImageBitmap(1280, 720);
    const { environment } = createCaptureEnvironment(bitmap, () => createEncodedBlob(1024));

    await expect(capture(0, environment)).rejects.toThrow(RangeError);
  });
});
