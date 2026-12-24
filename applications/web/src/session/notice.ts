import { NOTICE_IN_MILLISECONDS } from "@ovr/copilot/session/limits";

import type { NoticeBoardRequest } from "@/session/schema";

export function createNoticeBoard(request: NoticeBoardRequest): (text: string) => void {
  const { timers, show } = request;
  let timerId: number | undefined;

  return function showNotice(text: string): void {
    if (timerId !== undefined) {
      timers.cancelTimeout(timerId);
      timerId = undefined;
    }

    show(text);

    if (text !== "") {
      timerId = timers.scheduleTimeout(() => show(""), NOTICE_IN_MILLISECONDS);
    }
  };
}
