import type { Provider } from "@ovr/contracts/provider/schema";
import type { KeyMessages } from "@ovr/ui/key/messages";

export function describeKeyError(
  rawKey: string,
  provider: Provider,
  messages: KeyMessages,
): string {
  const trimmedKey = rawKey.trim();

  if (trimmedKey.length === 0) {
    return messages.emptyError;
  }

  if (/\s/.test(trimmedKey)) {
    return messages.spacesError;
  }

  return provider === "openai" ? messages.openaiPrefixError : messages.geminiPrefixError;
}
