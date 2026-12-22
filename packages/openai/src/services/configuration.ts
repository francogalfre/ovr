import type { JsonObject } from "@ovr/contracts/live/contract";

import { OPENAI_BACKEND_MODEL, OPENAI_LIVE_MODEL } from "@ovr/openai/limits";
import type { OpenAILiveSessionOptions } from "@ovr/openai/options";
import { buildFunctionTool } from "@ovr/openai/tools/definitions";

export function buildSessionConfiguration(options: OpenAILiveSessionOptions): JsonObject {
  return {
    model: options.model ?? OPENAI_LIVE_MODEL,
    instructions: options.systemInstruction,
    delegation: {
      type: "responses",
      responses: {
        model: OPENAI_BACKEND_MODEL,
        instructions: options.backendInstruction,
        tools: options.tools.map(buildFunctionTool),
        tool_choice: "auto",
      },
    },
  };
}
