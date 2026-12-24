import { COORDINATE_MAXIMUM } from "@ovr/contracts/point/limits";

import {
  CROP_MARGIN_RATIO,
  MAXIMUM_UPSCALE,
  MAXIMUM_WORKING_SIDE_IN_PIXELS,
} from "@ovr/vision/contour/limits";
import type { Position, Rectangle, ViewRequest, WorkingView } from "@ovr/vision/contour/schema";

export function buildWorkingView({
  imageWidth,
  imageHeight,
  target,
}: ViewRequest): WorkingView | null {
  const [top, left, bottom, right] = target.box;
  const box = {
    left: (left / COORDINATE_MAXIMUM) * imageWidth,
    top: (top / COORDINATE_MAXIMUM) * imageHeight,
    right: (right / COORDINATE_MAXIMUM) * imageWidth,
    bottom: (bottom / COORDINATE_MAXIMUM) * imageHeight,
  };

  if (box.right - box.left < 1 || box.bottom - box.top < 1) {
    return null;
  }

  const crop = growRectangle(box, imageWidth, imageHeight);
  const cropWidth = crop.right - crop.left;
  const cropHeight = crop.bottom - crop.top;
  const scale = Math.min(
    MAXIMUM_WORKING_SIDE_IN_PIXELS / Math.max(cropWidth, cropHeight),
    MAXIMUM_UPSCALE,
  );
  const width = Math.max(1, Math.round(cropWidth * scale));
  const height = Math.max(1, Math.round(cropHeight * scale));
  const toWorking = (x: number, y: number): Position => ({
    x: ((x - crop.left) * width) / cropWidth,
    y: ((y - crop.top) * height) / cropHeight,
  });
  const [pointY, pointX] = target.point;
  const start = toWorking(box.left, box.top);
  const end = toWorking(box.right, box.bottom);

  return {
    crop,
    width,
    height,
    box: { left: start.x, top: start.y, right: end.x, bottom: end.y },
    point: toWorking(
      (pointX / COORDINATE_MAXIMUM) * imageWidth,
      (pointY / COORDINATE_MAXIMUM) * imageHeight,
    ),
  };
}

function growRectangle(box: Rectangle, imageWidth: number, imageHeight: number): Rectangle {
  const horizontal = (box.right - box.left) * CROP_MARGIN_RATIO;
  const vertical = (box.bottom - box.top) * CROP_MARGIN_RATIO;

  return {
    left: Math.max(0, Math.floor(box.left - horizontal)),
    top: Math.max(0, Math.floor(box.top - vertical)),
    right: Math.min(imageWidth, Math.ceil(box.right + horizontal)),
    bottom: Math.min(imageHeight, Math.ceil(box.bottom + vertical)),
  };
}
