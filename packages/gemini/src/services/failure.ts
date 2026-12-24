import { z } from "zod";

const INVALID_KEY_REASON = "API_KEY_INVALID";

const DAILY_QUOTA_PATTERN = /per.?day/i;

const MINUTE_QUOTA_PATTERN = /per.?minute/i;

const FailureBodySchema = z.object({
  error: z.object({
    details: z
      .array(
        z.looseObject({
          reason: z.string().optional(),
          violations: z.array(z.looseObject({ quotaId: z.string().optional() })).default([]),
        }),
      )
      .default([]),
  }),
});

const FailureResponseSchema = z.union([
  FailureBodySchema,
  z.array(FailureBodySchema).transform((bodies) => bodies[0]),
]);

type FailureDetails = z.infer<typeof FailureBodySchema>["error"]["details"];

export async function describeGeminiFailure(response: Response): Promise<string> {
  const { status } = response;
  const body = await response.text().catch(() => "");

  const details = readFailureDetails(body);

  if (status === 401 || details.some((detail) => detail.reason === INVALID_KEY_REASON)) {
    return `Gemini rejected the API key (invalid_api_key, status ${status})`;
  }

  switch (status) {
    case 403:
    case 404:
      return `This Gemini key has no access to the model (model_unavailable, status ${status})`;
    case 429:
      return isDailyQuotaUsedUp(details)
        ? "Gemini daily quota used up (daily_quota, rate_limited, status 429)"
        : "Gemini rate limit reached (rate_limited, status 429)";
    default:
      return `Gemini request failed (request_failed, status ${status})`;
  }
}

function isDailyQuotaUsedUp(details: FailureDetails): boolean {
  const quotaIds = details.flatMap((detail) =>
    detail.violations.map((violation) => violation.quotaId ?? ""),
  );

  return (
    quotaIds.some((quotaId) => DAILY_QUOTA_PATTERN.test(quotaId)) &&
    !quotaIds.some((quotaId) => MINUTE_QUOTA_PATTERN.test(quotaId))
  );
}

function readFailureDetails(body: string): FailureDetails {
  try {
    const failure = FailureResponseSchema.parse(JSON.parse(body));

    return failure?.error.details ?? [];
  } catch {
    return [];
  }
}
