import type { Drawing } from "@ovr/contracts/overlay/drawing";
import type { NormalizedPoint, PixelPoint } from "@ovr/contracts/overlay/schema";

import { normalizedPointFromVideoPoint } from "@/overlay/project";
import { TRACKING_LOST_FRAME_TOLERANCE } from "@/tracking/limits";
import { locateTemplate } from "@/tracking/locate";
import type {
  GrayFrame,
  SearchFrames,
  TrackedDrawing,
  TrackingEngine,
  TrackingRole,
  TrackingUpdate,
} from "@/tracking/schema";
import { listDrawingTargets, updateDrawingWithTargets } from "@/tracking/targets";
import { buildTemplates } from "@/tracking/templates";

function createTrackedDrawing(drawing: Drawing, reference: GrayFrame | null): TrackedDrawing {
  return {
    drawing,
    templates: reference === null ? null : buildTemplates(drawing, reference),
    lostFrameCount: 0,
    isVisible: true,
  };
}

function moveTargets(
  drawing: Drawing,
  trackedPoints: ReadonlyMap<TrackingRole, NormalizedPoint>,
): Drawing {
  const targets = listDrawingTargets(drawing);
  const shifts = targets.flatMap((target) => {
    const point = trackedPoints.get(target.role);

    return point === undefined
      ? []
      : [{ x: point.x - target.point.x, y: point.y - target.point.y }];
  });
  const shift = {
    x: shifts.reduce((sum, delta) => sum + delta.x, 0) / shifts.length,
    y: shifts.reduce((sum, delta) => sum + delta.y, 0) / shifts.length,
  };
  const allPoints = new Map(
    targets.map((target) => [
      target.role,
      trackedPoints.get(target.role) ?? {
        x: target.point.x + shift.x,
        y: target.point.y + shift.y,
      },
    ]),
  );

  return updateDrawingWithTargets(drawing, allPoints);
}

function markLost(tracked: TrackedDrawing): TrackingUpdate[] {
  tracked.lostFrameCount += 1;

  if (!tracked.isVisible || tracked.lostFrameCount < TRACKING_LOST_FRAME_TOLERANCE) {
    return [];
  }

  tracked.isVisible = false;

  return [{ drawingId: tracked.drawing.id, drawing: tracked.drawing, isVisible: false }];
}

function followCenters(
  tracked: TrackedDrawing,
  centers: readonly PixelPoint[],
  frame: GrayFrame,
): TrackingUpdate[] {
  const trackedPoints = new Map<TrackingRole, NormalizedPoint>();
  let hasMoved = false;

  for (const [index, template] of (tracked.templates ?? []).entries()) {
    const center = centers[index] ?? template.center;
    const point = { x: center.x + template.offset.x, y: center.y + template.offset.y };

    hasMoved ||= center.x !== template.center.x || center.y !== template.center.y;
    template.center = center;
    trackedPoints.set(template.role, normalizedPointFromVideoPoint(point, frame));
  }

  const hasReturned = !tracked.isVisible;

  tracked.lostFrameCount = 0;
  tracked.isVisible = true;

  if (!hasMoved && !hasReturned) {
    return [];
  }

  tracked.drawing = moveTargets(tracked.drawing, trackedPoints);

  return [{ drawingId: tracked.drawing.id, drawing: tracked.drawing, isVisible: true }];
}

function processDrawing(tracked: TrackedDrawing, frames: SearchFrames): TrackingUpdate[] {
  tracked.templates ??= buildTemplates(tracked.drawing, frames.full);

  if (tracked.templates.length === 0) {
    return [];
  }

  const centers = tracked.templates.flatMap((template) => {
    const center = locateTemplate(frames, template);

    return center === null ? [] : [center];
  });

  if (centers.length < tracked.templates.length) {
    return markLost(tracked);
  }

  return followCenters(tracked, centers, frames.full);
}

export function createTrackingEngine(): TrackingEngine {
  const trackedById = new Map<string, TrackedDrawing>();

  return {
    addDrawing: (drawing, reference = null) => {
      trackedById.set(drawing.id, createTrackedDrawing(drawing, reference));
    },
    removeDrawing: (drawingId) => {
      trackedById.delete(drawingId);
    },
    processFrame: (frame) => {
      const frames: SearchFrames = { full: frame, small: null };

      return [...trackedById.values()].flatMap((tracked) => processDrawing(tracked, frames));
    },
  };
}
