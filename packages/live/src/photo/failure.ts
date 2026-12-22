import { buildRefusal } from "@ovr/live/photo/refusal";
import type { PhotoRefusal } from "@ovr/live/photo/schema";

const PHOTO_FAILURES = [
  { marker: "(timeout)", reason: "reading took too long", advice: "Try once more." },
  {
    marker: "(network)",
    reason: "the network failed",
    advice: "Ask the user to check the connection, then try once more.",
  },
  {
    marker: "rate_limited",
    reason: "the rate limit was reached",
    advice: "Wait a few seconds, then try once.",
  },
  { marker: "invalid_api_key", reason: "the key was rejected", advice: "Tell the user." },
  {
    marker: "model_unavailable",
    reason: "the key has no access to the reading model",
    advice: "Tell the user.",
  },
  { marker: "malformed", reason: "the answer could not be read", advice: "Try once more." },
  { marker: "has no answer", reason: "the answer could not be read", advice: "Try once more." },
] as const;

export function describePhotoFailure(message: string): PhotoRefusal {
  const known = PHOTO_FAILURES.find(({ marker }) => message.includes(marker));

  if (known === undefined) {
    return buildRefusal("the request failed", "Tell the user or try once more.");
  }

  return buildRefusal(known.reason, known.advice);
}
