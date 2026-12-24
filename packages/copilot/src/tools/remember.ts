import type { LiveToolCall, LiveToolOutput } from "@ovr/contracts/live/contract";
import { RememberArgumentsSchema } from "@ovr/contracts/memory/schema";
import type { SaveOutcome } from "@ovr/copilot/memory/schema";
import type { RememberDependencies } from "@ovr/copilot/tools/schema";

const OUTCOME_NOTES = {
  stored: null,
  session:
    "Memory is off, so this lasts only for this session. The user can turn it on in settings.",
  unavailable: "The memory on this device could not be read, so this lasts only for this session.",
  deleted:
    "The memory on this device was deleted from another tab, so it is now off here and this lasts only for this session.",
  failed: "Memory is on but saving failed. This is not saved on the device. Say so.",
} as const satisfies Record<SaveOutcome, string | null>;

export async function answerRememberToolCall(
  toolCall: LiveToolCall,
  { memoryStore, readHeldKeys }: RememberDependencies,
): Promise<LiveToolOutput> {
  const parsedArguments = RememberArgumentsSchema.safeParse(toolCall.arguments);

  if (!parsedArguments.success) {
    const reason = parsedArguments.error.issues[0]?.message ?? "Invalid arguments";

    return { error: `Nothing was remembered. ${reason}.` };
  }

  if (containsKey(parsedArguments.data.fact, readHeldKeys())) {
    return { error: "Nothing was remembered. API keys are never remembered." };
  }

  const note = OUTCOME_NOTES[await memoryStore.remember(parsedArguments.data)];

  return note === null ? { remembered: true } : { remembered: true, storedOnDevice: false, note };
}

function containsKey(fact: string, keys: readonly string[]): boolean {
  const joinedFact = fact.replaceAll(/\s/gu, "").toLowerCase();

  return keys.some((key) => joinedFact.includes(key.toLowerCase()));
}
