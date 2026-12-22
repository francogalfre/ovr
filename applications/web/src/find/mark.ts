import type { Drawing, DrawingStore } from "@ovr/contracts/overlay/drawing";

import type { Marking, SearchOutcome } from "@/find/schema";

const FIND_MARK_PREFIX = "find-";

export function markFound(
  callId: string,
  { markings, frame }: Extract<SearchOutcome, { kind: "found" }>,
  drawingStore: DrawingStore,
): void {
  for (const [index, marking] of markings.entries()) {
    for (const drawing of buildFindDrawings(`${FIND_MARK_PREFIX}${callId}-${index + 1}`, marking)) {
      drawingStore.addDrawing(drawing, frame);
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
