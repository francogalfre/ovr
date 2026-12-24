// From a box on the picture to where hands work, in the thing's own frame: its centre is the origin,
// measures are metres, x goes right, y up and z toward the viewer.
import { Vector3 } from "three";

import type { HandAction } from "@ovr/contracts/hands/schema";

import { readWay } from "@ovr/drawing/hands/motion/way";

export type Target = {
  readonly radius: number;
  readonly halfHeight: number;
  readonly axis: Vector3;
  readonly from: Vector3;
};

export type PictureBox = {
  readonly x: number;
  readonly y: number;
  readonly width: number;
  readonly height: number;
};

export type Picture = { readonly width: number; readonly height: number };

export type Placement = { readonly pixelsPerMeter: number; readonly target: Target };

export type PlaceRequest = {
  action: HandAction;
  box: PictureBox;
  picture: Picture;
  pixelsPerMeter?: number | undefined;
};

export const HAND_LENGTH_IN_METERS = 0.18;

const SHORTEST_HAND_RATIO = 0.26;

const LONGEST_HAND_RATIO = 0.8;

export function placeTarget(request: PlaceRequest): Placement {
  const { action, box, picture } = request;
  const short = Math.min(picture.width, picture.height);
  const measured = (box.width / (action.centimeters / 100)) * HAND_LENGTH_IN_METERS;
  const length = Math.min(
    short * LONGEST_HAND_RATIO,
    Math.max(short * SHORTEST_HAND_RATIO, measured),
  );
  const pixelsPerMeter = request.pixelsPerMeter ?? length / HAND_LENGTH_IN_METERS;
  const axis = action.facing === "up" ? new Vector3(0, 0.77, 0.64) : new Vector3(0, 0, 1);
  const from = selectSide({ action, box, picture }, length);

  return {
    pixelsPerMeter,
    target: {
      radius: box.width / 2 / pixelsPerMeter,
      halfHeight: box.height / 2 / pixelsPerMeter,
      axis,
      from,
    },
  };
}

function selectSide({ action, box, picture }: PlaceRequest, length: number): Vector3 {
  const right = action.hand === "right" ? 1 : -1;
  const centerX = box.x + box.width / 2;
  const below = picture.height - box.y - box.height / 2;
  const beside = action.hand === "right" ? picture.width - centerX : centerX;

  if (action.movement === "turn") {
    return new Vector3(right * 0.97, -0.24, 0.05).normalize();
  }

  if (action.movement === "hold" || action.movement === "cut") {
    return new Vector3(right * 0.85, -0.45, 0.25).normalize();
  }

  if (action.movement === "open") {
    return readWay(action)
      .multiplyScalar(-1)
      .add(new Vector3(right * 0.35, -0.35, 0.3))
      .normalize();
  }

  if (below > length * 0.75) {
    return new Vector3(right * 0.45, -0.85, 0.25).normalize();
  }

  if (beside > length * 0.6) {
    return new Vector3(right * 0.95, -0.2, 0.25).normalize();
  }

  return new Vector3(right * 0.5, 0.82, 0.25).normalize();
}
