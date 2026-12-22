import { z } from "zod";

import { SketchStrokeSchema } from "@ovr/contracts/sketch/schema";
import type { AnswerFetcher } from "@ovr/contracts/answer/schema";
import type { Provider } from "@ovr/contracts/provider/schema";
import type { Logger } from "@ovr/observability/schema";

export type SketchRequest = {
  provider: Provider;
  apiKey: string;
  fetch: AnswerFetcher;
  subjects: readonly string[];
  rescueDelayInMilliseconds?: number | undefined;
  logger?: Logger | undefined;
  parentSpanId?: string | null | undefined;
};

export type SketchAttempt = {
  request: SketchRequest;
  logger: Logger;
  parentSpanId: string | null;
};

const AnsweredDrawingSchema = z.object({
  index: z.number().int().optional().catch(undefined),
  strokes: z.array(SketchStrokeSchema.nullable().catch(null)),
});

export const ModelSketchSchema = z.object({
  drawings: z.array(AnsweredDrawingSchema.nullable().catch(null)),
});

export type AnsweredDrawing = z.infer<typeof AnsweredDrawingSchema>;
