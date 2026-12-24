import type { RetryOptions } from "@ovr/contracts/live/schema";

export const CONNECTION_RETRY_DELAY_IN_MILLISECONDS = 700;

const TRANSIENT_MESSAGE_PATTERN = /(status |\()5\d\d\b|returned an invalid/;

export function isTransientFailure(error: Error): boolean {
  return (
    error instanceof TypeError ||
    error instanceof SyntaxError ||
    TRANSIENT_MESSAGE_PATTERN.test(error.message)
  );
}

export async function sendOnceMore<Answer>(
  send: () => Promise<Answer>,
  { signal, wait = sleep }: RetryOptions,
): Promise<Answer> {
  try {
    return await send();
  } catch (error) {
    if (signal.aborted || !(error instanceof Error) || !isTransientFailure(error)) {
      throw error;
    }

    await wait(CONNECTION_RETRY_DELAY_IN_MILLISECONDS);

    if (signal.aborted) {
      throw error;
    }

    return send();
  }
}

function sleep(milliseconds: number): Promise<void> {
  return new Promise((resolve) => {
    globalThis.setTimeout(resolve, milliseconds);
  });
}
