import type { Drawing, DrawingEntry, DrawingStore } from "@ovr/contracts/overlay/drawing";
import type { FigureColor } from "@ovr/contracts/overlay/figures";

import { normalizeTarget } from "@/overlay/targets";

const INK_ORDER = ["white", "yellow", "blue", "pink", "green", "orange"] as const;

function isMark(drawing: Drawing): boolean {
  return drawing.kind !== "figure" && drawing.kind !== "diagram" && drawing.style !== "error";
}

function collectInks(drawings: readonly Drawing[]): Map<string, FigureColor> {
  return new Map(
    drawings
      .filter(isMark)
      .map((drawing) => [normalizeTarget(drawing.target), drawing.color ?? "white"]),
  );
}

function selectFreeInk(inksByTarget: ReadonlyMap<string, FigureColor>): FigureColor {
  const usedInks = [...inksByTarget.values()];
  const countUses = (ink: FigureColor): number => usedInks.filter((used) => used === ink).length;
  const [leastUsedInk] = INK_ORDER.toSorted(
    (first, second) => countUses(first) - countUses(second),
  );

  return leastUsedInk ?? "white";
}

export function assignInks(
  drawings: readonly Drawing[],
  entries: readonly DrawingEntry[],
): Drawing[] {
  const inksByTarget = collectInks(entries.map((entry) => entry.drawing));

  for (const [target, ink] of collectInks(drawings.filter((drawing) => drawing.color))) {
    inksByTarget.set(target, ink);
  }

  return drawings.map((drawing) => {
    if (!isMark(drawing)) {
      return drawing;
    }

    const target = normalizeTarget(drawing.target);
    const color = drawing.color ?? inksByTarget.get(target) ?? selectFreeInk(inksByTarget);

    inksByTarget.set(target, color);

    return color === "white" ? drawing : { ...drawing, color };
  });
}

export function removeRecoloredMarks(drawings: readonly Drawing[], store: DrawingStore): void {
  const recolored = new Set(
    drawings
      .filter((drawing) => isMark(drawing) && drawing.color !== undefined)
      .map((drawing) => `${drawing.kind}:${normalizeTarget(drawing.target)}`),
  );

  for (const { drawing } of store.getDrawings()) {
    if (isMark(drawing) && recolored.has(`${drawing.kind}:${normalizeTarget(drawing.target)}`)) {
      store.removeDrawing(drawing.id);
    }
  }
}
