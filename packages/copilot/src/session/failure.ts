import { describeMicrophoneFailure } from "@ovr/copilot/audio/microphone";
import type { MicrophoneFailure } from "@ovr/copilot/audio/schema";
import type { FailurePattern, SessionFailure } from "@ovr/copilot/session/schema";

const FAILURE_PATTERNS: readonly FailurePattern[] = [
  { failure: "dailyQuota", pattern: /daily_quota|^(?!.*per.?minute).*per.?day/is },
  {
    failure: "noCredit",
    pattern:
      /\b402\b|no_credit|insufficient_quota|credit_balance_exhausted|(spend|usage)_limit_exceeded/i,
  },
  { failure: "unreachable", pattern: /\bunreachable\b/i },
  { failure: "expired", pattern: /session_expired/i },
  { failure: "rejectedSetup", pattern: /rejected_setup/i },
  {
    failure: "limit",
    pattern: /\b429\b|rate.?limit|quota|billing|credit|resource.?exhausted|too_many_requests/i,
  },
  {
    failure: "invalidKey",
    pattern:
      /\b401\b|api.?key not valid|(invalid|incorrect).{0,12}api.?key|invalid_api_key|unauthenticated/i,
  },
  {
    failure: "noModelAccess",
    pattern:
      /\b(403|404)\b|model_not_found|invalid_model|model_unavailable|does not have access|permission.?denied|model.{0,60}not found/i,
  },
];

const MICROPHONE_FAILURES = {
  denied: "microphoneDenied",
  missing: "microphoneMissing",
  insecure: "insecure",
  failed: "generic",
} as const satisfies Record<MicrophoneFailure, SessionFailure>;

export function classifyFailureMessage(message: string): SessionFailure {
  const match = FAILURE_PATTERNS.find((candidate) => candidate.pattern.test(message));

  return match?.failure ?? "generic";
}

export function classifyMicrophoneError(error: Error): SessionFailure {
  return MICROPHONE_FAILURES[describeMicrophoneFailure(error)];
}
