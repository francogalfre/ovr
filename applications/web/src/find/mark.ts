import type { Drawing, DrawingStore } from "@ovr/contracts/overlay/drawing";

import type { Marking, SearchOutcome } from "@/find/schema";
import { normalizeTarget } from "@/overlay/targets";

const FIND_MARK_PREFIX = "find-";

export function markFound(
  callId: string,
  { markings, frame }: Extract<SearchOutcome, { kind: "found" }>,
  drawingStore: DrawingStore,
): void {
  for (const [index, marking] of markings.entries()) {
    removeEarlierMarks(marking.target.name, drawingStore);

    for (const drawing of buildFindDrawings(`${FIND_MARK_PREFIX}${callId}-${index + 1}`, marking)) {
      drawingStore.addDrawing(drawing, frame);
    }
  }
}

function removeEarlierMarks(name: string, drawingStore: DrawingStore): void {
  const thing = normalizeTarget(name);

  for (const { drawing } of drawingStore.getDrawings()) {
    const target = normalizeTarget(drawing.target);
    const isSameThing = target === thing || target.startsWith(`${thing} (`);

    if (drawing.id.startsWith(FIND_MARK_PREFIX) && isSameThing) {
      drawingStore.removeDrawing(drawing.id);
    }
  }
}

function buildFindDrawings(id: string, { target, point }: Marking): Drawing[] {
  const shared = { style: "normal", target: target.label } as const;

  return [
    { ...shared, id, kind: "ring", center: point },
    { ...shared, id: `${id}-label`, kind: "label", point, text: target.name },
  ];
}
