import type { BoxDrawing, Drawing } from "@ovr/contracts/overlay/drawing";
import type { NormalizedPoint, PixelSize } from "@ovr/contracts/overlay/schema";

import { normalizedPointFromVideoPoint, videoPointFromNormalizedPoint } from "@/overlay/project";
import { applyPose, measureScale } from "@/tracking/pose";
import type { Pose, TrackingRole } from "@/tracking/schema";
import { listDrawingTargets, updateDrawingWithTargets } from "@/tracking/targets";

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

function resizeBox(drawing: BoxDrawing, pose: Pose, frame: PixelSize): BoxDrawing {
  const center = movePoint(
    pose,
    { x: drawing.box.x + drawing.box.width / 2, y: drawing.box.y + drawing.box.height / 2 },
    frame,
  );
  const sides = videoPointFromNormalizedPoint(
    { x: drawing.box.width, y: drawing.box.height },
    frame,
  );
  const turned = normalizedPointFromVideoPoint(
    {
      x: Math.hypot(pose.cosine * sides.x, pose.sine * sides.y),
      y: Math.hypot(pose.sine * sides.x, pose.cosine * sides.y),
    },
    frame,
  );
  const box = {
    x: center.x - turned.x / 2,
    y: center.y - turned.y / 2,
    width: turned.x,
    height: turned.y,
  };

  return { ...drawing, box };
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
    return resizeBox(drawing, pose, frame);
  }

  const moved = updateDrawingWithTargets(drawing, moveTargetPoints(drawing, poses, frame));

  return moved.kind === "label" && pose !== undefined
    ? { ...moved, scale: measureScale(pose) }
    : moved;
}
