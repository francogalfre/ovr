const FAILURE_REASONS = [
  { marker: "(timeout)", reason: "the check took too long" },
  { marker: "(network)", reason: "the network failed" },
  { marker: "rate_limited", reason: "the rate limit was reached" },
  { marker: "invalid_api_key", reason: "the key was rejected" },
  { marker: "model_unavailable", reason: "the key has no access to the checking model" },
  { marker: "malformed", reason: "the answer could not be read" },
  { marker: "has no answer", reason: "the answer could not be read" },
] as const;

const UNKNOWN_FAILURE_REASON = "the check request failed";

export function describeCheckFailure(message: string): string {
  const known = FAILURE_REASONS.find(({ marker }) => message.includes(marker));

  return known?.reason ?? UNKNOWN_FAILURE_REASON;
}
