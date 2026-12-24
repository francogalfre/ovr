/*
 * What outlives one call: the request budget, the last view asked about and the
 * request still out, so that repeated calls cannot spend without limit.
 */
import type { ReferenceFrame } from "@ovr/contracts/overlay/drawing";
import { describeFinalFailure } from "@ovr/copilot/find/failure";
import {
  REPEATED_VIEW_WINDOW_IN_MILLISECONDS,
  REQUEST_WINDOW_IN_MILLISECONDS,
  SEARCH_MEMORY_IN_MILLISECONDS,
} from "@ovr/copilot/find/limits";
import { resetSearchWhenKeyChanges } from "@ovr/copilot/find/owner";
import type {
  LookRequest,
  SearchStore,
  SearchStoreState,
  ViewExpiry,
} from "@ovr/copilot/find/schema";
import { keyStore } from "@ovr/copilot/key/store";

export function createSearchStore(expireView: ViewExpiry = dropViewLater): SearchStore {
  const state: SearchStoreState = {
    keyChangeCount: 0,
    attemptCount: 0,
    inFlightCount: 0,
    sentAtInMilliseconds: [],
    missedCalls: null,
    askedView: null,
    failure: { count: 0, message: "" },
  };

  return {
    begin: () => beginAttempt(state),
    supersede: () => {
      state.attemptCount += 1;
    },
    cancel: () => {
      state.attemptCount += 1;
      state.missedCalls = null;
    },
    countMissedCalls: (key, now) => countMissedCalls(state, key, now),
    recordMissedCalls: (missedCalls) => {
      state.missedCalls = missedCalls;
    },
    trackRequest: (request) => {
      trackRequest(state, request);
      expireAskedView(state, expireView);
    },
    countExtraRequest: (now) => {
      state.sentAtInMilliseconds = [...state.sentAtInMilliseconds, now];
    },
    isRequestInFlight: () => state.inFlightCount > 0,
    countRecentRequests: (now) =>
      state.sentAtInMilliseconds.filter((sentAt) => now - sentAt < REQUEST_WINDOW_IN_MILLISECONDS)
        .length,
    readLastSentAt: () => state.sentAtInMilliseconds.at(-1) ?? Number.NEGATIVE_INFINITY,
    readAskedFrame: (key, now) => readAskedFrame(state, key, now),
    forgetView: () => {
      state.askedView = null;
    },
    readFailure: () => state.failure,
    reset: () => resetState(state),
  };
}

function beginAttempt(state: SearchStoreState): () => boolean {
  state.attemptCount += 1;

  const attempt = state.attemptCount;

  return () => attempt === state.attemptCount;
}

function resetState(state: SearchStoreState): void {
  state.attemptCount += 1;
  state.keyChangeCount += 1;
  state.inFlightCount = 0;
  state.sentAtInMilliseconds = [];
  state.missedCalls = null;
  state.askedView = null;
}

function countMissedCalls(state: SearchStoreState, key: string, now: number): number {
  const { missedCalls } = state;
  const isFresh =
    missedCalls?.key === key &&
    now - missedCalls.endedAtInMilliseconds < SEARCH_MEMORY_IN_MILLISECONDS;

  return isFresh ? missedCalls.count : 0;
}

function trackRequest(state: SearchStoreState, request: LookRequest): void {
  const { key, frame, nowInMilliseconds, answer } = request;
  const recent = state.sentAtInMilliseconds.filter(
    (sentAt) => nowInMilliseconds - sentAt < REQUEST_WINDOW_IN_MILLISECONDS,
  );

  state.sentAtInMilliseconds = [...recent, nowInMilliseconds];
  state.askedView = { key, frame, askedAtInMilliseconds: nowInMilliseconds };
  state.inFlightCount += 1;

  const { keyChangeCount } = state;

  void answer.then((settled) => {
    if (keyChangeCount !== state.keyChangeCount) {
      return;
    }

    state.inFlightCount -= 1;

    if (settled.kind === "failure" && describeFinalFailure(settled.message) !== null) {
      state.failure = { count: state.failure.count + 1, message: settled.message };
    }
  });
}

function expireAskedView(state: SearchStoreState, expireView: ViewExpiry): void {
  const { askedView } = state;

  expireView(() => {
    if (state.askedView === askedView) {
      state.askedView = null;
    }
  });
}

function dropViewLater(dropView: () => void): void {
  globalThis.setTimeout(dropView, REPEATED_VIEW_WINDOW_IN_MILLISECONDS);
}

function readAskedFrame(state: SearchStoreState, key: string, now: number): ReferenceFrame | null {
  const { askedView } = state;
  const isRecent =
    askedView?.key === key &&
    now - askedView.askedAtInMilliseconds < REPEATED_VIEW_WINDOW_IN_MILLISECONDS;

  return isRecent ? askedView.frame : null;
}

export const searchStore = createSearchStore();

resetSearchWhenKeyChanges(searchStore, keyStore);
