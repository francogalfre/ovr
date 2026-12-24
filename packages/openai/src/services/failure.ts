import { z } from "zod";

const CREDIT_CODE_PATTERN =
  /^(insufficient_quota|credit_balance_exhausted|\w+_(spend|usage)_limit_exceeded)$/;

const MODEL_CODE_PATTERN = /^(model_not_found|invalid_model)$/;

const INVALID_KEY_CODE = "invalid_api_key";

const REJECTED_SETUP_CODE = "responses_validation_failed";

const MODEL_ACCESS_PATTERN =
  /\bmodel\b.{0,80}\b(does not exist|(do|does) not have access)\b|\bmodel_not_found\b/i;

const FailureBodySchema = z.object({
  error: z.object({ code: z.string().nullish(), type: z.string().nullish() }),
});

export function describeOpenAIFailure(status: number): string {
  switch (status) {
    case 401:
      return "OpenAI rejected the API key (invalid_api_key, status 401)";
    case 403:
    case 404:
      return `This OpenAI key has no access to the model (model_unavailable, status ${status})`;
    case 429:
      return "OpenAI rate limit reached or no credit left (rate_limited, status 429)";
    default:
      return `OpenAI request failed (request_failed, status ${status})`;
  }
}

export async function describeOpenAIResponse(response: Response): Promise<string> {
  const { status } = response;
  const codes = await readFailureCodes(response);

  if (codes.some((code) => CREDIT_CODE_PATTERN.test(code))) {
    return `OpenAI has no credit left for this key (no_credit, status ${status})`;
  }

  if (codes.some((code) => MODEL_CODE_PATTERN.test(code))) {
    return `This OpenAI key has no access to the model (model_unavailable, status ${status})`;
  }

  if (codes.includes(INVALID_KEY_CODE)) {
    return describeOpenAIFailure(401);
  }

  return describeOpenAIFailure(status);
}

export function describeRuntimeFailure(code: string, message: string): string | null {
  if (CREDIT_CODE_PATTERN.test(code)) {
    return "OpenAI has no credit left for this key (no_credit)";
  }

  if (code !== REJECTED_SETUP_CODE) {
    return null;
  }

  return MODEL_ACCESS_PATTERN.test(message)
    ? "This OpenAI key has no access to the model (model_unavailable)"
    : "OpenAI rejected the drawing setup (rejected_setup)";
}

async function readFailureCodes(response: Response): Promise<string[]> {
  const parsed = FailureBodySchema.safeParse(await response.json().catch(() => null));

  if (!parsed.success) {
    return [];
  }

  const { code, type } = parsed.data.error;

  return [code ?? "", type ?? ""];
}
