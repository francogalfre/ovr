import type { SketchFailureReason } from "@ovr/drawing/sketch/schema";

const SKETCH_REASONS = [
  {
    marker: "rate_limited",
    reason: "rate limit reached",
    advice: "Wait a few seconds, then try once.",
  },
  { marker: "(timeout)", reason: "timeout", advice: "Try once more, with fewer drawings." },
  {
    marker: "model_unavailable",
    reason: "no access to the drawing model",
    advice: "Tell the user.",
  },
  {
    marker: "status 503",
    reason: "the drawing model is overloaded",
    advice: "Wait a few seconds, then try once.",
  },
  { marker: "invalid_api_key", reason: "the key was rejected", advice: "Tell the user." },
  {
    marker: "(network)",
    reason: "network failure",
    advice: "Check the connection and try once more.",
  },
  { marker: "malformed", reason: "unreadable answer", advice: "Try once more." },
  {
    marker: "no drawable strokes",
    reason: "the drawing came back empty",
    advice: "Try once more, describing the object more simply.",
  },
  { marker: "has no answer", reason: "unreadable answer", advice: "Try once more." },
] as const;

const UNKNOWN_SKETCH_REASON = {
  reason: "the request failed",
  advice: "Tell the user or try once more.",
} as const;

export function describeSketchFailure(message: string): SketchFailureReason {
  const known = SKETCH_REASONS.find(({ marker }) => message.includes(marker));

  if (known === undefined) {
    return UNKNOWN_SKETCH_REASON;
  }

  return { reason: known.reason, advice: known.advice };
}
