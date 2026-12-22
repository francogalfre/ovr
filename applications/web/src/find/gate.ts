/*
 * Decides which camera frame is worth a paid pointing request.
 */
import type { ReferenceFrame } from "@ovr/contracts/overlay/drawing";

import {
  BLURRED_HOLD_IN_MILLISECONDS,
  BLURRED_SHARPNESS_SHARE,
  MAXIMUM_SEARCH_REQUEST_COUNT,
  MINIMUM_REQUEST_GAP_IN_MILLISECONDS,
  SEARCH_SEND_WINDOW_IN_MILLISECONDS,
} from "@/find/limits";
import type { Search } from "@/find/schema";
import { hasViewChanged, measureSharpness } from "@/find/view";
import { describeUnreadableFrame } from "@/tools/light";

export function canStillAsk(search: Search, nowInMilliseconds: number): boolean {
  return (
    search.requestCount < MAXIMUM_SEARCH_REQUEST_COUNT &&
    nowInMilliseconds - search.startedAtInMilliseconds < SEARCH_SEND_WINDOW_IN_MILLISECONDS
  );
}

export function selectFrameToSend(
  search: Search,
  nowInMilliseconds: number,
): ReferenceFrame | null {
  const isTooSoon =
    nowInMilliseconds - search.sentAtInMilliseconds < MINIMUM_REQUEST_GAP_IN_MILLISECONDS;

  if (isTooSoon || !canStillAsk(search, nowInMilliseconds)) {
    return null;
  }

  const frame = search.dependencies.captureReference?.() ?? null;

  if (frame === null) {
    return null;
  }

  search.unreadableReason = describeUnreadableFrame(frame);

  if (search.unreadableReason !== null || isUnchanged(search, frame)) {
    return null;
  }

  return isWorthWaitingFor(search, frame, nowInMilliseconds) ? null : frame;
}

function isUnchanged({ askedFrame }: Search, frame: ReferenceFrame): boolean {
  return askedFrame !== null && !hasViewChanged(askedFrame, frame);
}

function isWorthWaitingFor(
  search: Search,
  frame: ReferenceFrame,
  nowInMilliseconds: number,
): boolean {
  const sharpness = measureSharpness(frame);
  const isBlurred = sharpness < search.sharpestSharpness * BLURRED_SHARPNESS_SHARE;

  search.sharpestSharpness = Math.max(search.sharpestSharpness, sharpness);

  if (!isBlurred) {
    search.blurredSinceInMilliseconds = null;

    return false;
  }

  search.blurredSinceInMilliseconds ??= nowInMilliseconds;

  return nowInMilliseconds - search.blurredSinceInMilliseconds < BLURRED_HOLD_IN_MILLISECONDS;
}
