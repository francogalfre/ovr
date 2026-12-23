import type { Drawing } from "@ovr/contracts/overlay/drawing";

import { buildClusters } from "@/tracking/cluster";
import { followCluster } from "@/tracking/follow";
import { moveDrawing } from "@/tracking/geometry";
import {
  TRACKING_LOST_GRACE_IN_MILLISECONDS,
  TRACKING_MINIMUM_LOST_FRAME_COUNT,
} from "@/tracking/limits";
import { hasPoseMoved } from "@/tracking/pose";
import type {
  GrayFrame,
  PatchCluster,
  SearchFrames,
  TrackedDrawing,
  TrackingEngine,
  TrackingUpdate,
} from "@/tracking/schema";

function createTrackedDrawing(
  drawing: Drawing,
  reference: GrayFrame | null,
  nowInMilliseconds: number,
): TrackedDrawing {
  return {
    lastSeenAtInMilliseconds: nowInMilliseconds,
    drawing,
    reference: drawing,
    clusters: reference === null ? null : buildClusters(drawing, reference),
    frameSize: { width: reference?.width ?? 0, height: reference?.height ?? 0 },
    lostFrameCount: 0,
    isVisible: true,
  };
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

function followPoses(
  tracked: TrackedDrawing,
  clusters: readonly PatchCluster[],
  nowInMilliseconds: number,
): TrackingUpdate[] {
  const hasMoved = clusters.some((cluster) =>
    hasPoseMoved(cluster.reportedPose, cluster.pose, cluster.target),
  );
  const hasReturned = !tracked.isVisible;

  tracked.lostFrameCount = 0;
  tracked.lastSeenAtInMilliseconds = nowInMilliseconds;
  tracked.isVisible = true;

  if (!hasMoved && !hasReturned) {
    return [];
  }

  for (const cluster of clusters) {
    cluster.reportedPose = cluster.pose;
  }

  const poses = new Map(clusters.map((cluster) => [cluster.role, cluster.pose]));

  tracked.drawing = moveDrawing(tracked.reference, poses, tracked.frameSize);

  return [{ drawingId: tracked.drawing.id, drawing: tracked.drawing, isVisible: true }];
}

function processDrawing(
  tracked: TrackedDrawing,
  frames: SearchFrames,
  nowInMilliseconds: number,
): TrackingUpdate[] {
  if (tracked.clusters === null) {
    tracked.clusters = buildClusters(tracked.reference, frames.full);
    tracked.frameSize = { width: frames.full.width, height: frames.full.height };
  }

  if (tracked.clusters.length === 0) {
    return [];
  }

  const followed = tracked.clusters.map((cluster) => ({
    cluster,
    pose: followCluster(frames, cluster),
  }));

  if (followed.some(({ pose }) => pose === null)) {
    return markLost(tracked, nowInMilliseconds);
  }

  for (const { cluster, pose } of followed) {
    cluster.pose = pose ?? cluster.pose;
  }

  return followPoses(tracked, tracked.clusters, nowInMilliseconds);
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
