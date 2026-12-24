/*
 * A slow or failed request is sent once more, and the first answer that parses wins.
 */
import type { Race, RaceClock, RaceOutcome, RaceRequest } from "@ovr/live/point/schema";

export const SECOND_REQUEST_DELAY_IN_MILLISECONDS = 2_500;

const REJECTED_KEY_MARKER = "invalid_api_key";

const RATE_LIMIT_MARKER = "rate_limited";

const MILLISECONDS_PER_SECOND = 1000;

const BROWSER_RACE_CLOCK: RaceClock = {
  now: () => performance.now(),
  schedule: (run, delayInMilliseconds) => {
    const timeoutId = globalThis.setTimeout(run, delayInMilliseconds);

    return () => globalThis.clearTimeout(timeoutId);
  },
};

export function raceRequests<Answer>(
  request: RaceRequest<Answer>,
  clock: RaceClock = BROWSER_RACE_CLOCK,
): Promise<RaceOutcome<Answer>> {
  const race: Race<Answer> = {
    request,
    clock,
    startedAt: clock.now(),
    first: new AbortController(),
    second: new AbortController(),
    hasStartedSecond: false,
    pendingCount: 0,
    rateLimit: null,
    cancelDelay: () => undefined,
    settle: Promise.withResolvers<RaceOutcome<Answer>>(),
  };

  race.cancelDelay = clock.schedule(() => startSecond(race), SECOND_REQUEST_DELAY_IN_MILLISECONDS);
  send(race, race.first);

  return race.settle.promise;
}

function send<Answer>(race: Race<Answer>, controller: AbortController): void {
  race.pendingCount += 1;
  void race.request.attempt(controller.signal).then(
    (answer) => win(race, answer, controller),
    (error: Error) => fail(race, error, controller),
  );
}

function startSecond<Answer>(race: Race<Answer>): boolean {
  if (race.hasStartedSecond || race.request.reserveExtraRequest?.() === false) {
    return false;
  }

  race.hasStartedSecond = true;
  send(race, race.second);

  return true;
}

function win<Answer>(race: Race<Answer>, answer: Answer, winner: AbortController): void {
  if (winner.signal.aborted) {
    return;
  }

  const loser = winner === race.first ? race.second : race.first;

  race.cancelDelay();
  loser.abort();
  race.settle.resolve({
    answer,
    hasStartedSecondRequest: race.hasStartedSecond,
    seconds: (race.clock.now() - race.startedAt) / MILLISECONDS_PER_SECOND,
  });
}

function fail<Answer>(race: Race<Answer>, error: Error, controller: AbortController): void {
  if (controller.signal.aborted) {
    return;
  }

  race.pendingCount -= 1;

  if (error.message.includes(REJECTED_KEY_MARKER)) {
    reject(race, error);

    return;
  }

  if (error.message.includes(RATE_LIMIT_MARKER)) {
    race.rateLimit = error;
  }

  if (race.pendingCount > 0 || (race.rateLimit === null && startSecond(race))) {
    return;
  }

  reject(race, race.rateLimit ?? error);
}

function reject<Answer>(race: Race<Answer>, error: Error): void {
  race.cancelDelay();
  race.first.abort();
  race.second.abort();
  race.settle.reject(error);
}
