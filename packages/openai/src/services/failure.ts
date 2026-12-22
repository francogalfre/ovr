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
