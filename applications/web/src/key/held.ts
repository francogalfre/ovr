import { keyStore } from "@/key/store";

export function readHeldKeys(): readonly string[] {
  return (["gemini", "openai"] as const).flatMap((provider) => keyStore.getKey(provider) ?? []);
}
