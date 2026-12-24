import { keyStore } from "@ovr/copilot/key/store";

export function readHeldKeys(): readonly string[] {
  return (["gemini", "openai"] as const).flatMap((provider) => keyStore.getKey(provider) ?? []);
}
