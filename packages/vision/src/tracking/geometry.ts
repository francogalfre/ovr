import type { Drawing } from "@ovr/contracts/overlay/drawing";
import type { NormalizedBox, NormalizedPoint, PixelSize } from "@ovr/contracts/overlay/schema";
import {
  normalizedPointFromVideoPoint,
  videoPointFromNormalizedPoint,
} from "@ovr/drawing/overlay/project";

import { applyPose, measureScale, measureTurn } from "@ovr/vision/tracking/pose";
import type { Pose, TrackingRole } from "@ovr/vision/tracking/schema";
import { listDrawingTargets, updateDrawingWithTargets } from "@ovr/vision/tracking/targets";

export function movePoint(pose: Pose, point: NormalizedPoint, frame: PixelSize): NormalizedPoint {
  const pixel = videoPointFromNormalizedPoint(point, frame);

  return normalizedPointFromVideoPoint(applyPose(pose, pixel), frame);
}

function moveTargetPoints(
  drawing: Drawing,
  poses: ReadonlyMap<TrackingRole, Pose>,
  frame: PixelSize,
): Map<TrackingRole, NormalizedPoint> {
  const targets = listDrawingTargets(drawing);
  const followed = targets.flatMap((target) => {
    const pose = poses.get(target.role);

    return pose === undefined ? [] : [{ target, point: movePoint(pose, target.point, frame) }];
  });
  const shift = { x: 0, y: 0 };

  for (const { target, point } of followed) {
    shift.x += (point.x - target.point.x) / followed.length;
    shift.y += (point.y - target.point.y) / followed.length;
  }

  return new Map(
    targets.map((target) => [
      target.role,
      followed.find((other) => other.target.role === target.role)?.point ?? {
        x: target.point.x + shift.x,
        y: target.point.y + shift.y,
      },
    ]),
  );
}

function moveBox(box: NormalizedBox, pose: Pose, frame: PixelSize): NormalizedBox {
  const center = movePoint(pose, { x: box.x + box.width / 2, y: box.y + box.height / 2 }, frame);
  const width = box.width * measureScale(pose);
  const height = box.height * measureScale(pose);

  return { x: center.x - width / 2, y: center.y - height / 2, width, height };
}

export function moveDrawing(
  drawing: Drawing,
  poses: ReadonlyMap<TrackingRole, Pose>,
  frame: PixelSize,
): Drawing {
  const pose = poses.get("center");

  if (drawing.kind === "outline" && pose !== undefined) {
    return { ...drawing, points: drawing.points.map((point) => movePoint(pose, point, frame)) };
  }

  if (drawing.kind === "box" && pose !== undefined) {
    const turn = (drawing.turn ?? 0) + measureTurn(pose);

    return { ...drawing, turn, box: moveBox(drawing.box, pose, frame) };
  }

  const moved = updateDrawingWithTargets(drawing, moveTargetPoints(drawing, poses, frame));

  const tipPose = poses.get("to");

  if (moved.kind === "arrow" && moved.tipBox !== undefined && tipPose !== undefined) {
    return { ...moved, tipBox: moveBox(moved.tipBox, tipPose, frame) };
  }

  return moved.kind === "label" && pose !== undefined
    ? { ...moved, scale: measureScale(pose) }
    : moved;
}
