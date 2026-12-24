import { z } from "zod";

const INVALID_KEY_REASON = "API_KEY_INVALID";

const DAILY_QUOTA_PATTERN = /per.?day/i;

const FailureBodySchema = z.object({
  error: z.object({
    details: z.array(z.looseObject({ reason: z.string().optional() })).default([]),
  }),
});

const FailureResponseSchema = z.union([
  FailureBodySchema,
  z.array(FailureBodySchema).transform((bodies) => bodies[0]),
]);

export async function describeGeminiFailure(response: Response): Promise<string> {
  const { status } = response;
  const body = await response.text().catch(() => "");

  if (status === 401 || hasInvalidKeyReason(body)) {
    return `Gemini rejected the API key (invalid_api_key, status ${status})`;
  }

  switch (status) {
    case 403:
    case 404:
      return `This Gemini key has no access to the model (model_unavailable, status ${status})`;
    case 429:
      return DAILY_QUOTA_PATTERN.test(body)
        ? "Gemini daily quota used up (daily_quota, rate_limited, status 429)"
        : "Gemini rate limit reached (rate_limited, status 429)";
    default:
      return `Gemini request failed (request_failed, status ${status})`;
  }
}

function hasInvalidKeyReason(body: string): boolean {
  try {
    const failure = FailureResponseSchema.parse(JSON.parse(body));

    return failure?.error.details.some((detail) => detail.reason === INVALID_KEY_REASON) ?? false;
  } catch {
    return false;
  }
}
