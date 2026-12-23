/*
  The web worker that cuts outlines. It decodes the frame the pointing request saw,
  crops each box and drops the picture when the message ends. Nothing is stored.
*/
import type { Coordinates } from "@ovr/contracts/point/schema";
import { POINT_IMAGE_MIME_TYPE } from "@ovr/contracts/point/limits";

import { cutOutline } from "@/contour/outline";
import { buildWorkingView } from "@/contour/region";
import type { OutlineTarget, SegmentationCommand, SegmentationResponse } from "@/contour/schema";

async function handleCommand({ data }: MessageEvent<SegmentationCommand>): Promise<void> {
  const picture = await decodePicture(data.image);
  const outlines = data.targets.map((target) => cutTarget(picture, target));
  const response: SegmentationResponse = { id: data.id, outlines };

  picture.close();
  self.postMessage(response, {});
}

function decodePicture(image: string): Promise<ImageBitmap> {
  const bytes = Uint8Array.from(atob(image), (character) => character.charCodeAt(0));

  return createImageBitmap(new Blob([bytes], { type: POINT_IMAGE_MIME_TYPE }));
}

function cutTarget(picture: ImageBitmap, target: OutlineTarget): Coordinates[] | null {
  const request = { imageWidth: picture.width, imageHeight: picture.height, target };
  const view = buildWorkingView(request);

  if (view === null) {
    return null;
  }

  const { crop, width, height } = view;
  const context = new OffscreenCanvas(width, height).getContext("2d", { willReadFrequently: true });

  if (context === null) {
    return null;
  }

  context.imageSmoothingQuality = "high";
  context.drawImage(
    picture,
    crop.left,
    crop.top,
    crop.right - crop.left,
    crop.bottom - crop.top,
    0,
    0,
    width,
    height,
  );

  return cutOutline(context.getImageData(0, 0, width, height), view, request);
}

self.addEventListener("message", handleCommand);
self.addEventListener("unhandledrejection", () => self.close());
