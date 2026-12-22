import type { ReferenceFrame } from "@ovr/contracts/overlay/drawing";

import { CAMERA_NOT_READY_REASON } from "@/find/gate";
import { MINIMUM_FIND_CONFIDENCE } from "@/find/limits";
import { findScreenSide, placeSighting } from "@/find/place";
import type { Judgement, Marking, Placement, Search, Sighting } from "@/find/schema";
import { normalizedPoint } from "@/overlay/batch";
import { normalizeTarget } from "@/overlay/targets";

export function judgeAnswer(
  search: Search,
  sightings: readonly Sighting[],
  sent: ReferenceFrame,
): Judgement {
  const ranked = sightings.toSorted(
    (first, second) => second.found.confidence - first.found.confidence,
  );
  const sure = ranked.filter(({ found }) => found.confidence >= MINIMUM_FIND_CONFIDENCE);

  if (sure.length > 0) {
    return judgeSure(search, sure, sent);
  }

  const [doubtful] = ranked;

  if (doubtful === undefined) {
    return {};
  }

  return judgeDoubtful(search, doubtful);
}

export function matchSightings(search: Search, found: readonly Sighting["found"][]): Sighting[] {
  return search.targets.flatMap((target) =>
    found
      .filter((point) => normalizeTarget(point.label) === normalizeTarget(target.label))
      .map((point) => ({ target, found: point })),
  );
}

function judgeDoubtful(search: Search, { target, found }: Sighting): Judgement {
  const side = findScreenSide(normalizedPoint(found.point), search.ports);

  if (search.targets.length === 1) {
    return { outcome: { kind: "unsure", target, side } };
  }

  return { doubt: { target, side, confidence: found.confidence } };
}

function judgeSure(search: Search, sure: readonly Sighting[], sent: ReferenceFrame): Judgement {
  const current = search.ports.captureReference?.() ?? null;

  if (current === null) {
    return { unreadableReason: CAMERA_NOT_READY_REASON };
  }

  const placed = sure.map(({ target, found }) => ({
    target,
    placement: placeSighting(normalizedPoint(found.point), sent, current, search.ports),
  }));
  const markings = placed.flatMap(({ target, placement }) => toMarking(target, placement));

  if (markings.length > 0) {
    const unique = new Map(markings.map((marking) => [marking.target.label, marking]));

    return { outcome: { kind: "found", markings: [...unique.values()], frame: current } };
  }

  for (const { target, placement } of placed) {
    if (placement.kind === "gone") {
      return { outcome: { kind: "gone", target, side: placement.side } };
    }
  }

  const unmarked = placed[0]?.target;

  return unmarked === undefined ? {} : { unmarked };
}

function toMarking(target: Marking["target"], placement: Placement): Marking[] {
  return placement.kind === "visible" ? [{ target, point: placement.point }] : [];
}
