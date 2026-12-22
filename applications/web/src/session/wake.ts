import type { ScreenAwakeRequest, ScreenWakeHolder, ScreenWakeSentinel } from "@/session/schema";

export function keepScreenAwake(request: ScreenAwakeRequest): () => void {
  const holder: ScreenWakeHolder = { sentinel: null, isPending: false, isStopped: false };

  function handleVisibilityChange(): void {
    acquireScreen(request, holder);
  }

  request.document.addEventListener("visibilitychange", handleVisibilityChange);
  handleVisibilityChange();

  return function releaseScreen(): void {
    holder.isStopped = true;
    request.document.removeEventListener("visibilitychange", handleVisibilityChange);

    if (holder.sentinel !== null) {
      releaseSentinel(request, holder.sentinel);
      holder.sentinel = null;
    }
  };
}

function acquireScreen(request: ScreenAwakeRequest, holder: ScreenWakeHolder): void {
  const { wakeLock, document } = request;
  const isHeld = holder.sentinel !== null && !holder.sentinel.released;

  if (wakeLock === undefined || document.hidden || holder.isPending || isHeld) {
    return;
  }

  holder.isPending = true;
  void wakeLock
    .request("screen")
    .then(
      (sentinel) => keepSentinel(request, holder, sentinel),
      (error: Error) => reportWakeFailure(request, error),
    )
    .finally(() => {
      holder.isPending = false;
    });
}

function keepSentinel(
  request: ScreenAwakeRequest,
  holder: ScreenWakeHolder,
  sentinel: ScreenWakeSentinel,
): void {
  if (holder.isStopped) {
    releaseSentinel(request, sentinel);
    return;
  }

  holder.sentinel = sentinel;
}

function releaseSentinel(request: ScreenAwakeRequest, sentinel: ScreenWakeSentinel): void {
  void sentinel.release().catch((error: Error) => reportWakeFailure(request, error));
}

function reportWakeFailure(request: ScreenAwakeRequest, error: Error): void {
  request.logger.warn("screen.wake.failed", { errorName: error.name });
}
