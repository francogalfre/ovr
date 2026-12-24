// A live model often sends the same call twice: the second one is answered from the first.
import type { HandsArguments } from "@ovr/contracts/hands/schema";

import type { HandsRun, HandsShow } from "@ovr/drawing/hands/schema";
import { normalizeTarget } from "@ovr/drawing/overlay/targets";

export function describeRequest({ hands, order }: HandsArguments): string {
  const normalized = hands.map((hand) => ({ ...hand, target: normalizeTarget(hand.target) }));

  return JSON.stringify({ order, hands: normalized });
}

export function isStillWanted({ generation, clearCount, dependencies }: HandsRun): boolean {
  return (
    dependencies.isCurrentSession?.() !== false &&
    dependencies.isSameCamera?.() !== false &&
    dependencies.handsStore.isCurrent(generation) &&
    dependencies.solidStore.readClearCount() === clearCount
  );
}

export function isRepeated(show: HandsShow, key: string): boolean {
  if (show.key !== key || !isStillWanted(show.run)) {
    return false;
  }

  return !show.isSettled || isOnScreen(show.run);
}

function isOnScreen({ callId, dependencies }: HandsRun): boolean {
  return dependencies.drawingStore
    .getDrawings()
    .some(
      ({ drawing, isVisible }) =>
        isVisible && dependencies.handsStore.find(drawing.id)?.showId === callId,
    );
}
