import type { AnswerFetcher } from "@ovr/contracts/answer/schema";
import type { JsonObject } from "@ovr/contracts/live/contract";
import type { ReserveExtraRequest } from "@ovr/contracts/point/schema";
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
};

export type RaceClock = {
  now: () => number;
  schedule: (run: () => void, delayInMilliseconds: number) => () => void;
};

export type RaceRequest<Answer> = {
  reserveExtraRequest?: ReserveExtraRequest | undefined;
  attempt: (signal: AbortSignal) => Promise<Answer>;
};

export type RaceOutcome<Answer> = {
  answer: Answer;
  hasStartedSecondRequest: boolean;
  seconds: number;
};

export type Race<Answer> = {
  request: RaceRequest<Answer>;
  clock: RaceClock;
  startedAt: number;
  first: AbortController;
  second: AbortController;
  hasStartedSecond: boolean;
  pendingCount: number;
  rateLimit: Error | null;
  cancelDelay: () => void;
  settle: PromiseWithResolvers<RaceOutcome<Answer>>;
};
