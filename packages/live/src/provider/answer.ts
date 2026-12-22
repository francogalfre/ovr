import type { AnswerService } from "@ovr/contracts/answer/schema";
import type { Provider } from "@ovr/contracts/provider/schema";
import { requestGeminiAnswer } from "@ovr/gemini/services/answer";
import { requestOpenAIAnswer } from "@ovr/openai/services/answer";

export function selectAnswerService(provider: Provider): AnswerService {
  return provider === "openai" ? requestOpenAIAnswer : requestGeminiAnswer;
}
