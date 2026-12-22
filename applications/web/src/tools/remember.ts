import type { LiveToolCall, LiveToolOutput } from "@ovr/contracts/live/contract";
import { RememberArgumentsSchema } from "@ovr/contracts/memory/schema";

import type { MemoryStore } from "@/memory/schema";

const SESSION_ONLY_NOTE =
  "This lasts only for this session. The user can turn on memory in the settings.";

export async function answerRememberToolCall(
  toolCall: LiveToolCall,
  memoryStore: Pick<MemoryStore, "remember">,
): Promise<LiveToolOutput> {
  const parsedArguments = RememberArgumentsSchema.safeParse(toolCall.arguments);

  if (!parsedArguments.success) {
    const reason = parsedArguments.error.issues[0]?.message ?? "Invalid arguments";

    return { error: `Nothing was remembered. ${reason}.` };
  }

  const isStoredOnDevice = await memoryStore.remember(parsedArguments.data);

  return isStoredOnDevice ? { remembered: true } : { remembered: true, note: SESSION_ONLY_NOTE };
}
