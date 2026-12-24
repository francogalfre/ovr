import { z } from "zod";

const ResponseReferenceSchema = z.object({ id: z.string() });

const FailedResponseSchema = ResponseReferenceSchema.extend({
  error: z.object({ code: z.string().nullish(), message: z.string().optional() }).nullish(),
});

const OutputItemSchema = z.object({
  type: z.string(),
  call_id: z.string().optional(),
  name: z.string().optional(),
  arguments: z.string().optional(),
});

const ResponseEventSchema = z.discriminatedUnion("type", [
  z.object({ type: z.literal("response.created"), response: ResponseReferenceSchema }),
  z.object({ type: z.literal("response.completed"), response: ResponseReferenceSchema }),
  z.object({ type: z.literal("response.failed"), response: FailedResponseSchema }),
  z.object({
    type: z.literal("error"),
    code: z.string().nullish(),
    message: z.string().optional(),
  }),
  z.object({ type: z.literal("response.incomplete"), response: ResponseReferenceSchema }),
  z.object({ type: z.literal("response.output_item.done"), item: OutputItemSchema }),
]);

const transcriptFields = {
  delta: z.string(),
  start_ms: z.number(),
  end_ms: z.number(),
};

const UsageSchema = z.object({ seconds: z.number() });

export const ServerEventSchema = z.discriminatedUnion("type", [
  z.object({ type: z.literal("session.started") }),
  z.object({ type: z.literal("session.input_transcript.delta"), ...transcriptFields }),
  z.object({ type: z.literal("session.output_transcript.delta"), ...transcriptFields }),
  z.object({ type: z.literal("session.usage.updated"), usage: UsageSchema }),
  z.object({
    type: z.literal("session.closed"),
    reason: z.string().optional(),
    usage: UsageSchema.optional(),
  }),
  z.object({
    type: z.literal("error"),
    error: z.object({ code: z.string().nullish(), message: z.string().optional() }),
  }),
  z.object({
    type: z.literal("response.event"),
    delegation_id: z.string().nullish(),
    event: ResponseEventSchema,
  }),
  z.object({ type: z.literal("session.delegation.created") }),
]);

export type ServerEvent = z.infer<typeof ServerEventSchema>;

export type ResponseEvent = z.infer<typeof ResponseEventSchema>;

export type OutputItem = z.infer<typeof OutputItemSchema>;

export type TranscriptFragment = {
  source: "user" | "model";
  delta: string;
  startInMilliseconds: number;
  endInMilliseconds: number;
};

export type TranscriptCaption = {
  source: "user" | "model";
  text: string;
  endInMilliseconds: number;
};

export type ServerFailure = {
  code: string;
  message: string;
};

export type ServerEventHandlers = {
  started: () => void;
  transcript: (fragment: TranscriptFragment) => void;
  usage: (activeSeconds: number) => void;
  closed: (reason: string) => void;
  failure: (failure: ServerFailure) => void;
  response: (delegationId: string, event: ResponseEvent) => void;
  delegation: () => void;
};

export type AppendEventType = "session.instructions.append" | "session.thinking.append";
