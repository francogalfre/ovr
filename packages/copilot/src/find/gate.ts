/*
 * Decides which camera frame is worth a paid pointing request.
 */
import type { ReferenceFrame } from "@ovr/contracts/overlay/drawing";
import { describeUnreadableFrame } from "@ovr/drawing/frame/light";
import {
  BLURRED_HOLD_IN_MILLISECONDS,
  BLURRED_SHARPNESS_SHARE,
  MAXIMUM_SEARCH_REQUEST_COUNT,
  MAXIMUM_WINDOW_REQUEST_COUNT,
  MINIMUM_REQUEST_GAP_IN_MILLISECONDS,
  MINIMUM_SHARPNESS,
  SEARCH_SEND_WINDOW_IN_MILLISECONDS,
} from "@ovr/copilot/find/limits";
import type { FrameChoice, Search } from "@ovr/copilot/find/schema";
import { hasViewChanged, measureSharpness } from "@ovr/copilot/find/view";

export const CAMERA_NOT_READY_REASON = "the camera is not ready";

export function isBudgetSpent({ ports }: Search, nowInMilliseconds: number): boolean {
  return ports.searchStore.countRecentRequests(nowInMilliseconds) >= MAXIMUM_WINDOW_REQUEST_COUNT;
}

export function canStillAsk(search: Search, nowInMilliseconds: number): boolean {
  return (
    search.requestCount < MAXIMUM_SEARCH_REQUEST_COUNT &&
    nowInMilliseconds - search.startedAtInMilliseconds < SEARCH_SEND_WINDOW_IN_MILLISECONDS &&
    !isBudgetSpent(search, nowInMilliseconds)
  );
}

export function selectFrameToSend(search: Search, nowInMilliseconds: number): FrameChoice | null {
  const { searchStore, captureReference } = search.ports;
  const isTooSoon =
    nowInMilliseconds - searchStore.readLastSentAt() < MINIMUM_REQUEST_GAP_IN_MILLISECONDS;

  if (isTooSoon || searchStore.isRequestInFlight() || !canStillAsk(search, nowInMilliseconds)) {
    return null;
  }

  const frame = captureReference?.() ?? null;
  const unreadableReason =
    frame === null ? CAMERA_NOT_READY_REASON : describeUnreadableFrame(frame);
  const { sharpestSharpness, blurredSinceInMilliseconds } = search;
  const rejected = {
    frame: null,
    unreadableReason,
    sharpestSharpness,
    blurredSinceInMilliseconds,
  };

  if (
    frame === null ||
    unreadableReason !== null ||
    isUnchanged(search, frame, nowInMilliseconds)
  ) {
    return rejected;
  }

  return chooseSharpFrame(search, frame, nowInMilliseconds);
}

function isUnchanged(search: Search, frame: ReferenceFrame, nowInMilliseconds: number): boolean {
  const askedFrame = search.ports.searchStore.readAskedFrame(search.key, nowInMilliseconds);

  return askedFrame !== null && !hasViewChanged(askedFrame, frame);
}

function chooseSharpFrame(
  search: Search,
  frame: ReferenceFrame,
  nowInMilliseconds: number,
): FrameChoice {
  const sharpness = measureSharpness(frame);
  const sharpestSharpness = Math.max(search.sharpestSharpness, sharpness);
  const isBlurred =
    sharpness < MINIMUM_SHARPNESS || sharpness < sharpestSharpness * BLURRED_SHARPNESS_SHARE;
  const blurredSinceInMilliseconds = isBlurred
    ? (search.blurredSinceInMilliseconds ?? nowInMilliseconds)
    : null;
  const isHeld =
    blurredSinceInMilliseconds !== null &&
    nowInMilliseconds - blurredSinceInMilliseconds < BLURRED_HOLD_IN_MILLISECONDS;

  return {
    frame: isHeld ? null : frame,
    unreadableReason: null,
    sharpestSharpness,
    blurredSinceInMilliseconds,
  };
}
