import type { Drawing, DrawingEntry, DrawingStore } from "@ovr/contracts/overlay/drawing";
import type { NormalizedBox } from "@ovr/contracts/overlay/schema";
import { findRequestedLabel } from "@ovr/live/point/label";

import { isAnchor } from "@ovr/drawing/overlay/anchor";
import { MINIMUM_SAME_THING_OVERLAP } from "@ovr/drawing/overlay/limits";
import type { Replacement } from "@ovr/drawing/overlay/contract";

const STEP_ID_PREFIX = "step-";

const LABEL_ID_SUFFIX = "-label";

export function replaceMarked(drawings: readonly Drawing[], store: DrawingStore): Replacement {
  const reused = new Set<string>();
  const claimed = new Set<string>();
  const replaced = drawings.map((drawing) => {
    const matches = findSameThing(drawing, store.getDrawings(), claimed);
    const [kept, ...others] = sortKeepableFirst(drawing, matches);

    for (const match of matches) {
      claimed.add(match.id);
    }

    for (const other of others) {
      removeMark(other, store);
    }

    if (kept === undefined) {
      return drawing;
    }

    return takeOver(drawing, kept, store, reused);
  });

  return { drawings: replaced, reusedIds: [...reused] };
}

function takeOver(
  drawing: Drawing,
  previous: Drawing,
  store: DrawingStore,
  reused: Set<string>,
): Drawing {
  const color = drawing.color ?? previous.color;
  const colored = color === undefined ? drawing : { ...drawing, color };

  if (!canKeepId(drawing, previous)) {
    removeMark(previous, store);

    return colored;
  }

  removeSiblingLabel(previous, store);
  reused.add(previous.id);

  return { ...colored, id: previous.id };
}

function canKeepId(drawing: Drawing, previous: Drawing): boolean {
  return (
    drawing.kind === previous.kind &&
    drawing.id.startsWith(STEP_ID_PREFIX) === previous.id.startsWith(STEP_ID_PREFIX)
  );
}

function sortKeepableFirst(drawing: Drawing, matches: readonly Drawing[]): Drawing[] {
  return matches.toSorted(
    (first, second) => Number(canKeepId(drawing, second)) - Number(canKeepId(drawing, first)),
  );
}

function removeMark(drawing: Drawing, store: DrawingStore): void {
  removeSiblingLabel(drawing, store);
  store.removeDrawing(drawing.id);
}

function removeSiblingLabel({ id, kind }: Drawing, store: DrawingStore): void {
  if (kind !== "label") {
    store.removeDrawing(`${id}${LABEL_ID_SUFFIX}`);
  }
}

function findSameThing(
  drawing: Drawing,
  entries: readonly DrawingEntry[],
  claimed: ReadonlySet<string>,
): Drawing[] {
  return entries
    .map((entry) => entry.drawing)
    .filter((previous) => !claimed.has(previous.id) && isSameThing(drawing, previous));
}

function isSameThing(drawing: Drawing, previous: Drawing): boolean {
  const role = describeRole(drawing);

  if (role === null || role !== describeRole(previous)) {
    return false;
  }

  return isSameTarget(drawing, previous) || isOverlapping(drawing, previous);
}

function describeRole(drawing: Drawing): "mark" | "movement" | "label" | null {
  if (isAnchor(drawing)) {
    return null;
  }

  switch (drawing.kind) {
    case "box":
    case "ring":
    case "outline":
      return "mark";
    case "arrow":
      return drawing.toTarget === undefined ? "mark" : "movement";
    case "label":
      return "label";
    case "figure":
    case "diagram":
      return null;
  }
}

function isSameTarget(drawing: Drawing, previous: Drawing): boolean {
  if (findRequestedLabel(drawing.target, [previous.target]) === null) {
    return false;
  }

  if (drawing.kind !== "arrow" || previous.kind !== "arrow" || drawing.toTarget === undefined) {
    return true;
  }

  return findRequestedLabel(drawing.toTarget, [previous.toTarget ?? ""]) !== null;
}

function isOverlapping(drawing: Drawing, previous: Drawing): boolean {
  const box = readBounds(drawing);
  const previousBox = readBounds(previous);

  if (drawing.kind !== previous.kind || box === null || previousBox === null) {
    return false;
  }

  return measureOverlap(box, previousBox) > MINIMUM_SAME_THING_OVERLAP;
}

function readBounds(drawing: Drawing): NormalizedBox | null {
  if (drawing.kind === "box") {
    return drawing.box;
  }

  if (drawing.kind !== "outline") {
    return null;
  }

  const xs = drawing.points.map((point) => point.x);
  const ys = drawing.points.map((point) => point.y);
  const x = Math.min(...xs);
  const y = Math.min(...ys);

  return { x, y, width: Math.max(...xs) - x, height: Math.max(...ys) - y };
}

function measureOverlap(first: NormalizedBox, second: NormalizedBox): number {
  const width =
    Math.min(first.x + first.width, second.x + second.width) - Math.max(first.x, second.x);
  const height =
    Math.min(first.y + first.height, second.y + second.height) - Math.max(first.y, second.y);
  const shared = Math.max(width, 0) * Math.max(height, 0);
  const total = first.width * first.height + second.width * second.height - shared;

  return total <= 0 ? 0 : shared / total;
}
