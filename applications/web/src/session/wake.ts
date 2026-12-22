import type { ScreenAwakeRequest } from "@/session/schema";

export function keepScreenAwake(request: ScreenAwakeRequest): () => void {
  const { wakeLock, document, logger } = request;
  let isReleased = false;
  let releaseLock: (() => Promise<void>) | null = null;

  async function acquire(): Promise<void> {
    if (wakeLock === undefined || document.hidden) {
      return;
    }

    try {
      const sentinel = await wakeLock.request("screen");

      if (isReleased) {
        await sentinel.release();
        return;
      }

      releaseLock = () => sentinel.release();
    } catch (error) {
      logger.warn("screen.wake.failed", {
        errorName: error instanceof Error ? error.name : "unknown",
      });
    }
  }

  function handleVisibilityChange(): void {
    void acquire();
  }

  document.addEventListener("visibilitychange", handleVisibilityChange);
  void acquire();

  return function releaseScreen(): void {
    isReleased = true;
    document.removeEventListener("visibilitychange", handleVisibilityChange);
    void releaseLock?.();
  };
}
