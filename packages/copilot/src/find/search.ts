/*
 * One bounded search: a request at a time, checked every tick so that a clear,
 * a newer search, the camera or the session can end it while a request is out.
 */
import { describeFinalFailure } from "@ovr/copilot/find/failure";
import { canStillAsk, isBudgetSpent, selectFrameToSend } from "@ovr/copilot/find/gate";
import { judgeAnswer, matchSightings } from "@ovr/copilot/find/judge";
import {
  MAXIMUM_SEARCH_REQUEST_COUNT,
  SEARCH_DEADLINE_IN_MILLISECONDS,
  SEARCH_TICK_IN_MILLISECONDS,
} from "@ovr/copilot/find/limits";
import { lookForTargets } from "@ovr/copilot/find/look";
import type {
  Judgement,
  LookAnswer,
  Search,
  SearchOutcome,
  SearchRequest,
} from "@ovr/copilot/find/schema";

const UNCHANGED_VIEW_REASON = "the view has not changed since the last look";

const WAITING_REASON = "an earlier look has not answered yet";

const NO_ANSWER_REASON = "the pointing model did not answer";

export function searchForTargets(request: SearchRequest): Promise<SearchOutcome> {
  return runSearch(beginSearch(request));
}

function beginSearch(request: SearchRequest): Search {
  return {
    ...request,
    cameraSource: request.ports.readCameraSource(),
    failureCountAtStart: request.ports.searchStore.readFailure().count,
    startedAtInMilliseconds: request.ports.searchClock.now(),
    requestCount: 0,
    answerCount: 0,
    pending: null,
    sharpestSharpness: 0,
    blurredSinceInMilliseconds: null,
    unreadableReason: null,
    failureMessage: null,
    unmarked: null,
    doubt: null,
  };
}

async function runSearch(search: Search): Promise<SearchOutcome> {
  const interruption = describeInterruption(search);

  if (interruption !== null) {
    return interruption;
  }

  const now = search.ports.searchClock.now();

  if (isOver(search, now)) {
    return describeEnd(search, now);
  }

  sendIfWorthIt(search, now);

  const answer = await waitForTick(search);
  const outcome = answer === null || hasRunOut(search) ? null : takeAnswer(search, answer);

  return outcome ?? runSearch(search);
}

function waitForTick({ pending, ports }: Search): Promise<LookAnswer | null> {
  const tick = ports.searchClock.wait(SEARCH_TICK_IN_MILLISECONDS).then(() => null);

  return pending === null ? tick : Promise.race([pending, tick]);
}

function describeInterruption(search: Search): SearchOutcome | null {
  const reason = describeStop(search);

  if (reason !== null) {
    return { kind: "stopped", reason };
  }

  const failure = search.ports.searchStore.readFailure();

  return failure.count > search.failureCountAtStart ? describeFinalFailure(failure.message) : null;
}

function describeStop({ ports, isLatest, cameraSource }: Search): string | null {
  if (!ports.isCurrentSession()) {
    return "the session ended";
  }

  if (!isLatest()) {
    return "the marks were cleared or something newer was asked for";
  }

  const isSameView = ports.isSameCamera() && ports.readCameraSource() === cameraSource;

  if (!isSameView) {
    return "the camera changed";
  }

  const isWatching = ports.isCameraLive() && !ports.isPageHidden();

  return isWatching ? null : "the camera is off, frozen or hidden";
}

function hasRunOut({ startedAtInMilliseconds, ports }: Search): boolean {
  return ports.searchClock.now() - startedAtInMilliseconds >= SEARCH_DEADLINE_IN_MILLISECONDS;
}

function isOver(search: Search, now: number): boolean {
  return hasRunOut(search) || (search.pending === null && !canStillAsk(search, now));
}

function sendIfWorthIt(search: Search, now: number): void {
  const choice = search.pending === null ? selectFrameToSend(search, now) : null;

  if (choice === null) {
    return;
  }

  const { frame, unreadableReason, sharpestSharpness, blurredSinceInMilliseconds } = choice;

  Object.assign(search, { unreadableReason, sharpestSharpness, blurredSinceInMilliseconds });

  if (frame === null) {
    return;
  }

  const answer = lookForTargets(search.targets, frame, search.ports, () =>
    reserveExtraRequest(search),
  );

  search.requestCount += 1;
  search.pending = answer;
  search.ports.searchStore.trackRequest({
    key: search.key,
    frame,
    nowInMilliseconds: now,
    answer,
  });
}

function reserveExtraRequest(search: Search): boolean {
  const now = search.ports.searchClock.now();

  if (search.requestCount >= MAXIMUM_SEARCH_REQUEST_COUNT || isBudgetSpent(search, now)) {
    return false;
  }

  search.requestCount += 1;
  search.ports.searchStore.countExtraRequest(now);

  return true;
}

function takeAnswer(search: Search, answer: LookAnswer): SearchOutcome | null {
  search.pending = null;

  const interruption = describeInterruption(search);

  if (interruption !== null) {
    return interruption;
  }

  if (answer.kind === "failure") {
    search.failureMessage = answer.message;

    return describeFinalFailure(answer.message);
  }

  search.answerCount += 1;

  const sightings = matchSightings(search, answer.found);

  return applyJudgement(search, judgeAnswer(search, sightings, answer.frame));
}

function applyJudgement(search: Search, judgement: Judgement): SearchOutcome | null {
  const { outcome, unmarked, doubt, unreadableReason } = judgement;

  search.unmarked = unmarked ?? search.unmarked;
  search.unreadableReason = unreadableReason ?? search.unreadableReason;

  if (doubt !== undefined && doubt.confidence > (search.doubt?.confidence ?? -1)) {
    search.doubt = doubt;
  }

  return outcome ?? null;
}

function describeEnd(search: Search, now: number): SearchOutcome {
  if (search.doubt !== null) {
    return { kind: "unsure", target: search.doubt.target };
  }

  if (search.unmarked !== null) {
    return { kind: "unmarked", target: search.unmarked };
  }

  if (isBudgetSpent(search, now)) {
    return { kind: "limited" };
  }

  return { kind: "missed", reason: describeMiss(search) };
}

function describeMiss(search: Search): string | null {
  if (search.unreadableReason !== null) {
    return search.unreadableReason;
  }

  if (search.requestCount === 0) {
    return search.ports.searchStore.isRequestInFlight() ? WAITING_REASON : UNCHANGED_VIEW_REASON;
  }

  return search.answerCount === 0 && search.failureMessage !== null ? NO_ANSWER_REASON : null;
}
