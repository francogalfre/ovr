import type { AnswerFetcher } from "@ovr/contracts/answer/schema";
import type { Provider } from "@ovr/contracts/provider/schema";

export type CapturedRequest = {
  url: string;
  body: string;
};

export function answeringPhoto(
  provider: Provider,
  text: string,
  requests: CapturedRequest[] = [],
): AnswerFetcher {
  return async (url, options) => {
    requests.push({ url, body: String(options.body) });

    const envelope =
      provider === "gemini"
        ? { candidates: [{ content: { parts: [{ text }] } }] }
        : { output: [{ content: [{ text }] }] };

    return new Response(JSON.stringify(envelope), { status: 200 });
  };
}
