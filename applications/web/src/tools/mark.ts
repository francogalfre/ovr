import type { Drawing, DrawingStore } from "@ovr/contracts/overlay/drawing";

import { normalizedBox, normalizedPoint } from "@/overlay/batch";
import type { ProblemMarkRequest } from "@/tools/schema";

const CHECK_MARK_PREFIX = "step-check-";

const UNNAMED_PROBLEM_TARGET = "problem";

export function removeCheckMarks(drawingStore: DrawingStore): void {
  for (const { drawing } of drawingStore.getDrawings()) {
    if (drawing.id.startsWith(CHECK_MARK_PREFIX)) {
      drawingStore.removeDrawing(drawing.id);
    }
  }
}

export function markProblem(request: ProblemMarkRequest): void {
  const { drawingStore, reference } = request;

  for (const drawing of buildProblemDrawings(request)) {
    drawingStore.addDrawing(drawing, reference);
    drawingStore.keepDrawing(drawing.id);
  }
}

function buildProblemDrawings({ callId, region, label }: ProblemMarkRequest): Drawing[] {
  const id = `${CHECK_MARK_PREFIX}${callId}`;
  const shared = { style: "error", target: label || UNNAMED_PROBLEM_TARGET } as const;

  if (region.kind === "box") {
    const box = { ...shared, id, kind: "box", box: normalizedBox(region.box) } as const;

    return [label === "" ? box : { ...box, text: label }];
  }

  const center = normalizedPoint(region.point);
  const ring: Drawing = { ...shared, id, kind: "ring", center };

  if (label === "") {
    return [ring];
  }

  return [ring, { ...shared, id: `${id}-label`, kind: "label", point: center, text: label }];
}
