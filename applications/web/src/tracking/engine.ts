import { normalizedPointFromVideoPoint, videoPointFromNormalizedPoint } from "@/overlay/project";
import type { NormalizedPoint } from "@ovr/contracts/overlay/schema";
import type { Drawing } from "@ovr/contracts/overlay/drawing";
import { TRACKING_PATCH_SIZE_IN_PIXELS, TRACKING_SEARCH_RADIUS_IN_PIXELS } from "@/tracking/limits";
import { extractGrayPatch, findGrayPatchInFrame, isTrackingMatchConfident } from "@/tracking/match";
import type {
  GrayFrame,
  PatchTemplate,
  TrackingEngine,
  TrackingEngineState,
  TrackingRole,
  TrackingUpdate,
} from "@/tracking/schema";
import { listDrawingTargets, updateDrawingWithTargets } from "@/tracking/targets";

function buildTemplates(drawing: Drawing, frame: GrayFrame): PatchTemplate[] | null {
  const templates: PatchTemplate[] = [];
  const videoSize = { width: frame.width, height: frame.height };

  for (const target of listDrawingTargets(drawing)) {
    const center = videoPointFromNormalizedPoint(target.point, videoSize);
    const patch = extractGrayPatch(frame, center, TRACKING_PATCH_SIZE_IN_PIXELS);

    if (patch === null) {
      return null;
    }

    templates.push({
      targetId: target.id,
      drawingId: drawing.id,
      role: target.role,
      patch,
      center,
    });
  }

  return templates;
}

function addDrawing(state: TrackingEngineState, drawing: Drawing): void {
  state.drawings.set(drawing.id, drawing);
  state.templatesByDrawingId.delete(drawing.id);
}

function removeDrawing(state: TrackingEngineState, drawingId: string): void {
  state.drawings.delete(drawingId);
  state.templatesByDrawingId.delete(drawingId);
}

function trackTemplates(
  frame: GrayFrame,
  templates: readonly PatchTemplate[],
  trackedPoints: Map<TrackingRole, NormalizedPoint>,
): boolean {
  const videoSize = { width: frame.width, height: frame.height };
  let isVisible = true;

  for (const template of templates) {
    const match = findGrayPatchInFrame(
      frame,
      template.patch,
      template.center,
      TRACKING_SEARCH_RADIUS_IN_PIXELS,
    );

    if (!isTrackingMatchConfident(match.confidence)) {
      isVisible = false;
      continue;
    }

    template.center = match.center;
    trackedPoints.set(template.role, normalizedPointFromVideoPoint(match.center, videoSize));
  }

  return isVisible;
}

function processDrawing(
  state: TrackingEngineState,
  drawing: Drawing,
  frame: GrayFrame,
): TrackingUpdate {
  let templates = state.templatesByDrawingId.get(drawing.id);

  if (templates === undefined) {
    const initializedTemplates = buildTemplates(drawing, frame);

    if (initializedTemplates === null) {
      return { drawingId: drawing.id, drawing, isVisible: false };
    }

    templates = initializedTemplates;
    state.templatesByDrawingId.set(drawing.id, templates);
  }

  const trackedPoints = new Map<TrackingRole, NormalizedPoint>();

  if (!trackTemplates(frame, templates, trackedPoints)) {
    return { drawingId: drawing.id, drawing, isVisible: false };
  }

  const updatedDrawing = updateDrawingWithTargets(drawing, trackedPoints);

  state.drawings.set(drawing.id, updatedDrawing);

  return { drawingId: drawing.id, drawing: updatedDrawing, isVisible: true };
}

function processFrame(state: TrackingEngineState, frame: GrayFrame): readonly TrackingUpdate[] {
  const updates: TrackingUpdate[] = [];

  for (const drawing of state.drawings.values()) {
    updates.push(processDrawing(state, drawing, frame));
  }

  return updates;
}

export function createTrackingEngine(): TrackingEngine {
  const state: TrackingEngineState = {
    drawings: new Map(),
    templatesByDrawingId: new Map(),
  };

  return {
    addDrawing: (drawing: Drawing) => addDrawing(state, drawing),
    removeDrawing: (drawingId: string) => removeDrawing(state, drawingId),
    processFrame: (frame: GrayFrame) => processFrame(state, frame),
  };
}
