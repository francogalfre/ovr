import type { SearchOutcome } from "@ovr/copilot/find/schema";

const FINAL_FAILURES = [
  {
    marker: "rate_limited",
    reason: "rate limit reached",
    advice: "Tell the user. Wait a while before searching again.",
  },
  { marker: "invalid_api_key", reason: "the key was rejected", advice: "Tell the user." },
  {
    marker: "model_unavailable",
    reason: "the key has no access to the pointing model",
    advice: "Tell the user.",
  },
] as const;

export function describeFinalFailure(message: string): SearchOutcome | null {
  const failure = FINAL_FAILURES.find(({ marker }) => message.includes(marker));

  if (failure === undefined) {
    return null;
  }

  return { kind: "failed", reason: failure.reason, advice: failure.advice };
}
