import { GEMINI_ANSWER_MODEL, GEMINI_POINTING_MODEL } from "@ovr/gemini/limits";

import type {
  PointingRace,
  Race,
  RaceClock,
  RaceOutcome,
  RaceRequest,
} from "@ovr/live/point/schema";

export const SECOND_MODEL_DELAY_IN_MILLISECONDS = 2_500;

export const FIRST_MODEL_PAUSE_IN_MILLISECONDS = 60_000;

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

export function createPointingRace(clock: RaceClock = BROWSER_RACE_CLOCK): PointingRace {
  const pausedUntil = new Map<string, number>();

  return <Answer>(request: RaceRequest<Answer>) => {
    if (clock.now() < (pausedUntil.get(request.apiKey) ?? 0)) {
      return askSecondAlone(request, clock);
    }

    const race = createRace(request, clock, pausedUntil);

    race.cancelDelay = clock.schedule(() => startSecond(race), SECOND_MODEL_DELAY_IN_MILLISECONDS);
    void request.attempt("pointing", race.first.signal).then(
      (answer) => win(race, answer, race.first),
      (error: Error) => failFirst(race, error),
    );

    return race.settle.promise;
  };
}

async function askSecondAlone<Answer>(
  request: RaceRequest<Answer>,
  clock: RaceClock,
): Promise<RaceOutcome<Answer>> {
  const startedAt = clock.now();
  const answer = await request.attempt("fast", new AbortController().signal);

  return {
    answer,
    model: GEMINI_ANSWER_MODEL,
    hasStartedSecondModel: false,
    seconds: measureSeconds(clock, startedAt),
  };
}

function createRace<Answer>(
  request: RaceRequest<Answer>,
  clock: RaceClock,
  pausedUntil: Map<string, number>,
): Race<Answer> {
  return {
    request,
    clock,
    pausedUntil,
    startedAt: clock.now(),
    first: new AbortController(),
    second: new AbortController(),
    hasStartedSecond: false,
    firstFailure: null,
    secondFailure: null,
    cancelDelay: () => undefined,
    settle: Promise.withResolvers<RaceOutcome<Answer>>(),
  };
}

function startSecond<Answer>(race: Race<Answer>): boolean {
  const { request, second } = race;

  if (race.hasStartedSecond) {
    return true;
  }

  if (second.signal.aborted || request.reserveExtraRequest?.() === false) {
    return false;
  }

  race.hasStartedSecond = true;
  void request.attempt("fast", second.signal).then(
    (answer) => win(race, answer, race.second),
    (error: Error) => failSecond(race, error),
  );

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
    model: winner === race.first ? GEMINI_POINTING_MODEL : GEMINI_ANSWER_MODEL,
    hasStartedSecondModel: race.hasStartedSecond,
    seconds: measureSeconds(race.clock, race.startedAt),
  });
}

function failFirst<Answer>(race: Race<Answer>, error: Error): void {
  if (race.first.signal.aborted) {
    return;
  }

  race.firstFailure = error;
  race.cancelDelay();

  if (error.message.includes(RATE_LIMIT_MARKER)) {
    const until = race.clock.now() + FIRST_MODEL_PAUSE_IN_MILLISECONDS;

    race.pausedUntil.set(race.request.apiKey, until);
  }

  if (error.message.includes(REJECTED_KEY_MARKER) || !startSecond(race)) {
    reject(race, error);
  } else if (race.secondFailure !== null) {
    reject(race, race.secondFailure);
  }
}

function failSecond<Answer>(race: Race<Answer>, error: Error): void {
  if (race.second.signal.aborted) {
    return;
  }

  race.secondFailure = error;

  if (race.firstFailure !== null || error.message.includes(REJECTED_KEY_MARKER)) {
    reject(race, error);
  }
}

function reject<Answer>(race: Race<Answer>, error: Error): void {
  stop(race);
  race.settle.reject(error);
}

function stop<Answer>(race: Race<Answer>): void {
  race.cancelDelay();
  race.first.abort();
  race.second.abort();
}

function measureSeconds(clock: RaceClock, startedAt: number): number {
  return (clock.now() - startedAt) / MILLISECONDS_PER_SECOND;
}

export const sharedPointingRace = createPointingRace();
