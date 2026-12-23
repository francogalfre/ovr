import type { Coordinates } from "@ovr/contracts/point/schema";

import type { SegmentationResponse, SegmentationWorker } from "@/contour/schema";

export type FakeWorker = SegmentationWorker & {
  fail: () => void;
  isTerminated: () => boolean;
};

export function createFakeWorker(outlines: (Coordinates[] | null)[] | null): FakeWorker {
  const messages = new EventTarget();
  let isTerminated = false;

  return {
    postMessage: ({ id }) => {
      if (outlines === null) {
        return;
      }

      const data: SegmentationResponse = { id, outlines };

      queueMicrotask(() => messages.dispatchEvent(new MessageEvent("message", { data })));
    },
    addEventListener: (
      type: string,
      listener: (event: MessageEvent<SegmentationResponse>) => void,
    ) =>
      messages.addEventListener(type, (event) => {
        if (event instanceof MessageEvent) {
          listener(event);
        } else {
          listener(new MessageEvent("error"));
        }
      }),
    fail: () => messages.dispatchEvent(new Event("error")),
    terminate: () => {
      isTerminated = true;
    },
    isTerminated: () => isTerminated,
  };
}
