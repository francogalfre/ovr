import type { LiveToolCall, LiveToolOutput } from "@ovr/contracts/live/contract";
import { RememberArgumentsSchema } from "@ovr/contracts/memory/schema";

import type { MemoryStore, SaveOutcome } from "@/memory/schema";

const OUTCOME_NOTES = {
  stored: null,
  session:
    "Memory is off, so this lasts only for this session. The user can turn it on in settings.",
  unavailable: "The memory on this device could not be read, so this lasts only for this session.",
  failed: "Memory is on but saving failed. This is not saved on the device. Say so.",
} as const satisfies Record<SaveOutcome, string | null>;

export async function answerRememberToolCall(
  toolCall: LiveToolCall,
  memoryStore: Pick<MemoryStore, "remember">,
): Promise<LiveToolOutput> {
  const parsedArguments = RememberArgumentsSchema.safeParse(toolCall.arguments);

  if (!parsedArguments.success) {
    const reason = parsedArguments.error.issues[0]?.message ?? "Invalid arguments";

    return { error: `Nothing was remembered. ${reason}.` };
  }

  const note = OUTCOME_NOTES[await memoryStore.remember(parsedArguments.data)];

  return note === null ? { remembered: true } : { remembered: true, note };
}
