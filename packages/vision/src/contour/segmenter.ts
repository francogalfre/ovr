/*
  The web worker that cuts outlines. It decodes the frame the pointing request saw,
  crops each box, answers one outline at a time and then drops the picture.
  Nothing is stored.
*/
import type { Coordinates } from "@ovr/contracts/point/schema";
import { POINT_IMAGE_MIME_TYPE } from "@ovr/contracts/point/limits";

import {
  MAXIMUM_MODEL_SIDE_IN_PIXELS,
  SLOWEST_MODEL_IN_MILLISECONDS,
} from "@ovr/vision/contour/limits";
import { correctBox, correctRing } from "@ovr/vision/contour/correct";
import { toFrameRing, toWorkingRing } from "@ovr/vision/contour/frame";
import { loadModel } from "@ovr/vision/contour/magic";
import { cutOutline } from "@ovr/vision/contour/outline";
import { resizeProbability } from "@ovr/vision/contour/prior";
import { buildWorkingView } from "@ovr/vision/contour/region";
import { answerCommand } from "@ovr/vision/contour/respond";
import type {
  CutAnswer,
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
} from "@ovr/vision/contour/schema";

const isSupported = canCutHere();

const model: ModelState = { read: null, isRequested: false, isDisabled: false };

type PriorReading =
  | { kind: "ready"; prior: Probability | null }
  | { kind: "pending" }
  | { kind: "stopped" };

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

  applyModelPolicy(data.useModel);

  await answerCommand(data, {
    decodePicture,
    cutTarget: (picture, target) => cutTarget(data, picture, target),
    reply,
  });
}

function applyModelPolicy(useModel: boolean): void {
  if (useModel) {
    requestModel();
    return;
  }

  disableModel();
}

function disableModel(): void {
  model.isDisabled = true;
  model.isRequested = true;
  model.read = null;
}

function stopModel(): void {
  const wasDisabled = model.isDisabled;

  model.isDisabled = true;
  model.read = null;

  if (!wasDisabled) {
    reply({ kind: "model", state: "stopped" });
  }
}

async function requestModel(): Promise<void> {
  if (model.isDisabled || model.isRequested) {
    return;
  }

  model.isRequested = true;

  try {
    const reader = await loadModel();

    if (!model.isDisabled) {
      model.read = reader;
    }
  } catch {
    stopModel();
  }
}

function reply(response: SegmentationResponse): void {
  self.postMessage(response, {});
}

function decodePicture(image: string): Promise<ImageBitmap> {
  const bytes = Uint8Array.from(atob(image), (character) => character.charCodeAt(0));

  return createImageBitmap(new Blob([bytes], { type: POINT_IMAGE_MIME_TYPE }));
}

function cutTarget(
  command: SegmentationCommand,
  picture: ImageBitmap,
  target: OutlineTarget,
): CutAnswer {
  const request = { imageWidth: picture.width, imageHeight: picture.height, target };
  const view = buildWorkingView(request);

  if (view === null) {
    return emptyAnswer(command);
  }

  const image = readPixels(picture, view.crop, view.width, view.height);

  if (image === null) {
    return emptyAnswer(command);
  }

  if (command.kind === "correction") {
    return cutCorrection(picture, target, image, view, request);
  }

  return { outline: cutOutline(image, view, request, readPrior(picture, view)) };
}

function emptyAnswer(command: SegmentationCommand): CutAnswer {
  return command.kind === "correction" ? { outline: null, reason: "unchanged" } : { outline: null };
}

function cutCorrection(
  picture: ImageBitmap,
  target: OutlineTarget,
  image: PixelImage,
  view: WorkingView,
  request: ViewRequest,
): CutAnswer {
  const reading = readCorrectionPrior(picture, view);

  if (reading.kind !== "ready") {
    return { outline: null, reason: reading.kind };
  }

  if (reading.prior === null) {
    return { outline: null, reason: "unchanged" };
  }

  if (target.seed === undefined) {
    return { outline: null, reason: "unchanged" };
  }

  const outline =
    target.isBoxSeed === true
      ? correctBox(image, view, request, target.seed, reading.prior)
      : recutTarget(image, view, request, target.seed, reading.prior);

  return outline === null ? { outline: null, reason: "unchanged" } : { outline };
}

function readCorrectionPrior(picture: ImageBitmap, view: WorkingView): PriorReading {
  if (model.isDisabled) {
    return { kind: "stopped" };
  }

  if (model.read === null) {
    requestModel();
    return { kind: "pending" };
  }

  const prior = readPrior(picture, view);

  if (model.isDisabled) {
    return { kind: "stopped" };
  }

  return { kind: "ready", prior };
}

function recutTarget(
  image: PixelImage,
  view: WorkingView,
  request: ViewRequest,
  seed: readonly Coordinates[],
  prior: Probability,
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
      stopModel();
    }

    return probability;
  } catch {
    stopModel();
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
