// A live model often sends the same call twice: the second one is answered from the first.
import type { HandsArguments } from "@ovr/contracts/hands/schema";

import type { HandsDependencies, HandsRun, HandsShow } from "@ovr/drawing/hands/schema";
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

export function isRepeated(show: HandsShow, key: string, dependencies: HandsDependencies): boolean {
  if (
    show.key !== key ||
    !dependencies.handsStore.isCurrent(show.generation) ||
    dependencies.solidStore.readClearCount() !== show.clearCount
  ) {
    return false;
  }

  return !show.isSettled || isOnScreen(show.callId, dependencies);
}

function isOnScreen(callId: string, { drawingStore, handsStore }: HandsDependencies): boolean {
  return drawingStore
    .getDrawings()
    .some(({ drawing, isVisible }) => isVisible && handsStore.find(drawing.id)?.showId === callId);
}
