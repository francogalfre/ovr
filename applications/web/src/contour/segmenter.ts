/*
  The web worker that cuts outlines. It decodes the frame the pointing request saw,
  crops each box, answers one outline at a time and then drops the picture.
  Nothing is stored.
*/
import type { Coordinates } from "@ovr/contracts/point/schema";
import { POINT_IMAGE_MIME_TYPE } from "@ovr/contracts/point/limits";

import { MAXIMUM_MODEL_SIDE_IN_PIXELS, SLOWEST_MODEL_IN_MILLISECONDS } from "@/contour/limits";
import { correctBox, correctRing } from "@/contour/correct";
import { toFrameRing, toWorkingRing } from "@/contour/frame";
import { loadModel } from "@/contour/magic";
import { cutOutline } from "@/contour/outline";
import { resizeProbability } from "@/contour/prior";
import { buildWorkingView } from "@/contour/region";
import { answerCommand } from "@/contour/respond";
import type {
  ModelReader,
  ModelState,
  OutlineTarget,
  PixelImage,
  Position,
  Probability,
  Rectangle,
  SegmentationCommand,
  SegmentationResponse,
  ViewRequest,
  WorkingView,
} from "@/contour/schema";

const isSupported = canCutHere();

const model: ModelState = { read: null, isRequested: false };

function canCutHere(): boolean {
  try {
    return "createImageBitmap" in self && new OffscreenCanvas(1, 1).getContext("2d") !== null;
  } catch {
    return false;
  }
}

async function handleCommand({ data }: MessageEvent<SegmentationCommand>): Promise<void> {
  if (!isSupported) {
    reply({ kind: "unsupported" });
    return;
  }

  requestModel();

  await answerCommand(data, { decodePicture, cutTarget, reply });
}

async function requestModel(): Promise<void> {
  if (model.isRequested) {
    return;
  }

  model.isRequested = true;

  try {
    model.read = await loadModel();
  } catch {
    model.read = null;
  }
}

function reply(response: SegmentationResponse): void {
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

  const image = readPixels(picture, view.crop, view.width, view.height);

  if (image === null) {
    return null;
  }

  const prior = readPrior(picture, view);

  if (target.seed === undefined) {
    return cutOutline(image, view, request, prior);
  }

  if (target.isBoxSeed === true) {
    return correctBox(image, view, request, target.seed, prior);
  }

  return recutTarget(image, view, request, target.seed, prior);
}

function recutTarget(
  image: PixelImage,
  view: WorkingView,
  request: ViewRequest,
  seed: readonly Coordinates[],
  prior: Probability | null,
): Coordinates[] | null {
  const workingSeed = toWorkingRing(seed, view, request);
  const ring = correctRing(image, workingSeed, prior);

  return ring === null ? null : toFrameRing(ring, view, request);
}

function readPrior(picture: ImageBitmap, view: WorkingView): Probability | null {
  if (model.read === null) {
    return null;
  }

  const { crop, width, height, point } = view;
  const across = crop.right - crop.left;
  const down = crop.bottom - crop.top;
  const scale = Math.min(1, MAXIMUM_MODEL_SIDE_IN_PIXELS / Math.max(across, down));
  const input = readPixels(
    picture,
    crop,
    Math.max(1, Math.round(across * scale)),
    Math.max(1, Math.round(down * scale)),
  );

  if (input === null) {
    return null;
  }

  const probability = readModel(model.read, input, { x: point.x / width, y: point.y / height });

  return probability === null ? null : resizeProbability(probability, width, height);
}

function readModel(read: ModelReader, input: ImageData, point: Position): Probability | null {
  const startedAt = performance.now();

  try {
    const probability = read(input, point);

    if (performance.now() - startedAt > SLOWEST_MODEL_IN_MILLISECONDS) {
      model.read = null;
    }

    return probability;
  } catch {
    model.read = null;
    return null;
  }
}

function readPixels(
  picture: ImageBitmap,
  crop: Rectangle,
  width: number,
  height: number,
): ImageData | null {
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

  return context.getImageData(0, 0, width, height);
}

self.addEventListener("message", handleCommand);
