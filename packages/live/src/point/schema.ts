import type {
  AnswerFetcher,
  AnswerQuality,
  ReserveExtraRequest,
} from "@ovr/contracts/answer/schema";
import type { JsonObject } from "@ovr/contracts/live/contract";
import type { Provider } from "@ovr/contracts/provider/schema";
import type { Logger } from "@ovr/observability/schema";

export type PointAnswerRequest = {
  provider: Provider;
  fetch: AnswerFetcher;
  apiKey: string;
  image: string;
  prompt: string;
  responseSchema: JsonObject;
  logger: Logger;
  parentSpanId: string | null;
  reserveExtraRequest?: ReserveExtraRequest | undefined;
  race?: PointingRace | undefined;
};

export type RaceClock = {
  now: () => number;
  schedule: (run: () => void, delayInMilliseconds: number) => () => void;
};

export type RaceRequest<Answer> = {
  apiKey: string;
  reserveExtraRequest?: ReserveExtraRequest | undefined;
  attempt: (quality: AnswerQuality, signal: AbortSignal) => Promise<Answer>;
};

export type RaceOutcome<Answer> = {
  answer: Answer;
  model: string;
  hasStartedSecondModel: boolean;
  seconds: number;
};

export type PointingRace = <Answer>(request: RaceRequest<Answer>) => Promise<RaceOutcome<Answer>>;

export type Race<Answer> = {
  request: RaceRequest<Answer>;
  clock: RaceClock;
  pausedUntil: Map<string, number>;
  startedAt: number;
  first: AbortController;
  second: AbortController;
  hasStartedSecond: boolean;
  firstFailure: Error | null;
  secondFailure: Error | null;
  cancelDelay: () => void;
  settle: PromiseWithResolvers<RaceOutcome<Answer>>;
};
