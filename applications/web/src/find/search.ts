/*
 * One bounded search: a request at a time, checked every tick so that a clear,
 * a newer search, the camera or the session can end it while a request is out.
 */
import { describeFinalFailure } from "@/find/failure";
import { canStillAsk, selectFrameToSend } from "@/find/gate";
import { judgeAnswer, matchSightings } from "@/find/judge";
import { SEARCH_DEADLINE_IN_MILLISECONDS, SEARCH_TICK_IN_MILLISECONDS } from "@/find/limits";
import { lookForTargets } from "@/find/look";
import type { LookAnswer, Search, SearchOutcome, SearchReport, SearchRequest } from "@/find/schema";

const UNCHANGED_VIEW_REASON = "the view has not changed since the last look";

const NO_ANSWER_REASON = "the pointing model did not answer";

export async function searchForTargets(request: SearchRequest): Promise<SearchReport> {
  const search = beginSearch(request);
  const outcome = await runSearch(search);

  return { outcome, askedFrame: search.askedFrame };
}

function beginSearch(request: SearchRequest): Search {
  return {
    ...request,
    cameraSource: request.dependencies.readCameraSource(),
    startedAtInMilliseconds: request.dependencies.searchClock.now(),
    requestCount: 0,
    answerCount: 0,
    sentAtInMilliseconds: Number.NEGATIVE_INFINITY,
    pending: null,
    sharpestSharpness: 0,
    blurredSinceInMilliseconds: null,
    unreadableReason: null,
    failureMessage: null,
    unmarked: null,
  };
}

async function runSearch(search: Search): Promise<SearchOutcome> {
  const stopReason = describeStop(search);

  if (stopReason !== null) {
    return { kind: "stopped", reason: stopReason };
  }

  const now = search.dependencies.searchClock.now();

  if (isOver(search, now)) {
    return describeEnd(search);
  }

  sendIfWorthIt(search, now);

  const answer = await waitForTick(search);
  const outcome = answer === null ? null : takeAnswer(search, answer);

  return outcome ?? runSearch(search);
}

function waitForTick({ pending, dependencies }: Search): Promise<LookAnswer | null> {
  const tick = dependencies.searchClock.wait(SEARCH_TICK_IN_MILLISECONDS).then(() => null);

  return pending === null ? tick : Promise.race([pending, tick]);
}

function describeStop({ dependencies, isLatest, cameraSource }: Search): string | null {
  if (!dependencies.isCurrentSession()) {
    return "the session ended";
  }

  if (!isLatest()) {
    return "the marks were cleared or a newer search started";
  }

  const isSameView =
    dependencies.isSameCamera() && dependencies.readCameraSource() === cameraSource;

  if (!isSameView) {
    return "the camera changed";
  }

  const isWatching = dependencies.isCameraLive() && !dependencies.isPageHidden();

  return isWatching ? null : "the camera is off, frozen or hidden";
}

function isOver(search: Search, now: number): boolean {
  const hasRunOut = now - search.startedAtInMilliseconds >= SEARCH_DEADLINE_IN_MILLISECONDS;

  return hasRunOut || (search.pending === null && !canStillAsk(search, now));
}

function sendIfWorthIt(search: Search, now: number): void {
  if (search.pending !== null) {
    return;
  }

  const frame = selectFrameToSend(search, now);

  if (frame === null) {
    return;
  }

  search.requestCount += 1;
  search.sentAtInMilliseconds = now;
  search.askedFrame = frame;
  search.pending = lookForTargets(search.targets, frame, search.dependencies);
}

function takeAnswer(search: Search, answer: LookAnswer): SearchOutcome | null {
  search.pending = null;

  const stopReason = describeStop(search);

  if (stopReason !== null) {
    return { kind: "stopped", reason: stopReason };
  }

  if (answer.kind === "failure") {
    search.failureMessage = answer.message;
    search.askedFrame = null;

    return describeFinalFailure(answer.message);
  }

  search.answerCount += 1;

  return judgeAnswer(search, matchSightings(search, answer.found), answer.frame);
}

function describeEnd(search: Search): SearchOutcome {
  if (search.pending !== null) {
    search.askedFrame = null;
  }

  if (search.unmarked !== null) {
    return { kind: "unmarked", target: search.unmarked };
  }

  return { kind: "missed", reason: describeMiss(search) };
}

function describeMiss(search: Search): string | null {
  if (search.unreadableReason !== null) {
    return search.unreadableReason;
  }

  if (search.requestCount === 0) {
    return UNCHANGED_VIEW_REASON;
  }

  return search.answerCount === 0 && search.failureMessage !== null ? NO_ANSWER_REASON : null;
}
