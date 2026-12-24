import type { JsonObject } from "@ovr/contracts/live/contract";
import type { Logger } from "@ovr/observability/schema";

export type AnswerFetcher = (url: string, options: RequestInit) => Promise<Response>;

export type AnswerQuality = "fast" | "detailed";

export type AnswerRequest = {
  quality: AnswerQuality;
  fetch: AnswerFetcher;
  apiKey: string;
  prompt: string;
  image: string | null;
  responseName: string;
  responseSchema: JsonObject;
  timeoutInMilliseconds: number;
  logger?: Logger | undefined;
  parentSpanId?: string | null | undefined;
  signal?: AbortSignal | undefined;
  isHedged?: boolean | undefined;
};

export type AnswerService = (request: AnswerRequest) => Promise<string>;
