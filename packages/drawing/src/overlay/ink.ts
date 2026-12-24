import type { Drawing, DrawingEntry, DrawingStore } from "@ovr/contracts/overlay/drawing";
import type { FigureColor } from "@ovr/contracts/overlay/figures";

import { isAnchor } from "@ovr/drawing/overlay/anchor";
import { MARK_INK_ORDER } from "@ovr/drawing/overlay/limits";
import { normalizeTarget } from "@ovr/drawing/overlay/targets";

function isMark(drawing: Drawing): boolean {
  if (drawing.kind === "figure" || drawing.kind === "diagram") {
    return false;
  }

  return drawing.style !== "error" && !isAnchor(drawing);
}

function describeMark(drawing: Drawing): string {
  return `${drawing.kind}:${normalizeTarget(drawing.target)}`;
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
  const [leastUsedInk] = MARK_INK_ORDER.toSorted(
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

export function recolorMarks(drawings: readonly Drawing[], store: DrawingStore): void {
  const coloredMarks = drawings.filter((drawing) => isMark(drawing) && drawing.color !== undefined);
  const inksByTarget = collectInks(coloredMarks);
  const replacedMarks = new Set(coloredMarks.map(describeMark));

  for (const { drawing } of store.getDrawings().filter((entry) => isMark(entry.drawing))) {
    const color = inksByTarget.get(normalizeTarget(drawing.target));

    if (replacedMarks.has(describeMark(drawing))) {
      store.removeDrawing(drawing.id);
    } else if (color !== undefined) {
      store.recolorDrawing(drawing.id, color);
    }
  }
}
