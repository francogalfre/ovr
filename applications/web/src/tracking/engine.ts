import type { Drawing } from "@ovr/contracts/overlay/drawing";
import type { NormalizedPoint, PixelPoint } from "@ovr/contracts/overlay/schema";

import { normalizedPointFromVideoPoint } from "@/overlay/project";
import {
  TRACKING_LOST_GRACE_IN_MILLISECONDS,
  TRACKING_MINIMUM_LOST_FRAME_COUNT,
} from "@/tracking/limits";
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

function createTrackedDrawing(
  drawing: Drawing,
  reference: GrayFrame | null,
  nowInMilliseconds: number,
): TrackedDrawing {
  return {
    lastSeenAtInMilliseconds: nowInMilliseconds,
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

function isLostForTooLong(tracked: TrackedDrawing, nowInMilliseconds: number): boolean {
  return (
    tracked.lostFrameCount >= TRACKING_MINIMUM_LOST_FRAME_COUNT &&
    nowInMilliseconds - tracked.lastSeenAtInMilliseconds >= TRACKING_LOST_GRACE_IN_MILLISECONDS
  );
}

function markLost(tracked: TrackedDrawing, nowInMilliseconds: number): TrackingUpdate[] {
  tracked.lostFrameCount += 1;

  if (!tracked.isVisible || !isLostForTooLong(tracked, nowInMilliseconds)) {
    return [];
  }

  tracked.isVisible = false;

  return [{ drawingId: tracked.drawing.id, drawing: tracked.drawing, isVisible: false }];
}

function followCenters(
  tracked: TrackedDrawing,
  centers: readonly PixelPoint[],
  frame: GrayFrame,
  nowInMilliseconds: number,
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
  tracked.lastSeenAtInMilliseconds = nowInMilliseconds;
  tracked.isVisible = true;

  if (!hasMoved && !hasReturned) {
    return [];
  }

  tracked.drawing = moveTargets(tracked.drawing, trackedPoints);

  return [{ drawingId: tracked.drawing.id, drawing: tracked.drawing, isVisible: true }];
}

function processDrawing(
  tracked: TrackedDrawing,
  frames: SearchFrames,
  nowInMilliseconds: number,
): TrackingUpdate[] {
  tracked.templates ??= buildTemplates(tracked.drawing, frames.full);

  if (tracked.templates.length === 0) {
    return [];
  }

  const centers = tracked.templates.flatMap((template) => {
    const center = locateTemplate(frames, template);

    return center === null ? [] : [center];
  });

  if (centers.length < tracked.templates.length) {
    return markLost(tracked, nowInMilliseconds);
  }

  return followCenters(tracked, centers, frames.full, nowInMilliseconds);
}

export function createTrackingEngine(readNowInMilliseconds: () => number): TrackingEngine {
  const trackedById = new Map<string, TrackedDrawing>();

  return {
    addDrawing: (drawing, reference = null) => {
      const tracked = createTrackedDrawing(drawing, reference, readNowInMilliseconds());

      trackedById.set(drawing.id, tracked);
    },
    removeDrawing: (drawingId) => {
      trackedById.delete(drawingId);
    },
    processFrame: (frame) => {
      const frames: SearchFrames = { full: frame, small: null };

      const nowInMilliseconds = readNowInMilliseconds();

      return [...trackedById.values()].flatMap((tracked) =>
        processDrawing(tracked, frames, nowInMilliseconds),
      );
    },
  };
}
