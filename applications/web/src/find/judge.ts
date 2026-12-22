import type { ReferenceFrame } from "@ovr/contracts/overlay/drawing";

import { normalizedPoint } from "@/overlay/batch";
import { normalizeTarget } from "@/overlay/targets";
import { MINIMUM_FIND_CONFIDENCE } from "@/find/limits";
import { findScreenSide, placeSighting } from "@/find/place";
import type { Marking, Placement, Search, SearchOutcome, Sighting } from "@/find/schema";

export function judgeAnswer(
  search: Search,
  sightings: readonly Sighting[],
  sent: ReferenceFrame,
): SearchOutcome | null {
  const sure = sightings.filter(({ found }) => found.confidence >= MINIMUM_FIND_CONFIDENCE);

  if (sure.length > 0) {
    return judgeSure(search, sure, sent);
  }

  const [doubtful] = sightings;

  if (doubtful === undefined) {
    return null;
  }

  const side = findScreenSide(normalizedPoint(doubtful.found.point), search.dependencies);

  return { kind: "unsure", target: doubtful.target, side };
}

export function matchSightings(search: Search, found: readonly Sighting["found"][]): Sighting[] {
  return search.targets.flatMap((target) => {
    const match = found.find(
      (point) => normalizeTarget(point.label) === normalizeTarget(target.label),
    );

    return match === undefined ? [] : [{ target, found: match }];
  });
}

function judgeSure(
  search: Search,
  sure: readonly Sighting[],
  sent: ReferenceFrame,
): SearchOutcome | null {
  const current = search.dependencies.captureReference?.() ?? null;

  if (current === null) {
    return null;
  }

  const placed = sure.map(({ target, found }) => ({
    target,
    placement: placeSighting(normalizedPoint(found.point), sent, current, search.dependencies),
  }));
  const markings = placed.flatMap(({ target, placement }) => toMarking(target, placement));

  if (markings.length > 0) {
    return { kind: "found", markings, frame: current };
  }

  for (const { target, placement } of placed) {
    if (placement.kind === "gone") {
      return { kind: "gone", target, side: placement.side };
    }
  }

  search.unmarked = placed[0]?.target ?? null;
  search.askedFrame = null;

  return null;
}

function toMarking(target: Marking["target"], placement: Placement): Marking[] {
  return placement.kind === "visible" ? [{ target, point: placement.point }] : [];
}
