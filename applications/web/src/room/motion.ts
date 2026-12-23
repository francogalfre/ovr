import type { MotionSource } from "@/room/schema/state";

const GRANTED_ANSWER = "granted";

export async function requestMotionPermission(sources: readonly MotionSource[]): Promise<boolean> {
  const answers = sources.map(askSource);

  try {
    const settled = await Promise.all(answers);

    return settled.every((answer) => answer === GRANTED_ANSWER);
  } catch {
    return false;
  }
}

function askSource(source: MotionSource): Promise<string> {
  return source.requestPermission?.() ?? Promise.resolve(GRANTED_ANSWER);
}
