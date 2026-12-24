import type { ReferenceFrame } from "@ovr/contracts/overlay/drawing";
import { normalizedPoint } from "@ovr/drawing/overlay/batch";
import { normalizeTarget } from "@ovr/drawing/overlay/targets";
import { CAMERA_NOT_READY_REASON } from "@ovr/copilot/find/gate";
import { MINIMUM_FIND_CONFIDENCE } from "@ovr/copilot/find/limits";
import { placeSighting } from "@ovr/copilot/find/place";
import type { Judgement, Marking, Placement, Search, Sighting } from "@ovr/copilot/find/schema";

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
  if (search.targets.length === 1) {
    return { outcome: { kind: "unsure", target } };
  }

  return { doubt: { target, confidence: found.confidence } };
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
    return { outcome: { kind: "found", markings: keepFirstOfEach(markings), frame: current } };
  }

  for (const { target, placement } of placed) {
    if (placement.kind === "gone") {
      return { outcome: { kind: "gone", target, side: placement.side } };
    }
  }

  const unmarked = placed[0]?.target;

  return unmarked === undefined ? {} : { unmarked };
}

function keepFirstOfEach(markings: readonly Marking[]): Marking[] {
  return markings.filter(
    ({ target }, index) =>
      markings.findIndex((marking) => marking.target.label === target.label) === index,
  );
}

function toMarking(target: Marking["target"], placement: Placement): Marking[] {
  return placement.kind === "visible" ? [{ target, point: placement.point }] : [];
}
