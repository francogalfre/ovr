import type { Coordinates } from "@ovr/contracts/point/schema";

import type {
  SegmentationCommand,
  SegmentationResponse,
  SegmentationWorker,
} from "@ovr/vision/contour/schema";

export type FakeWorker = SegmentationWorker & {
  commands: SegmentationCommand[];
  send: (response: SegmentationResponse) => void;
  fail: () => void;
  isTerminated: () => boolean;
};

export type FakeAnswer = (command: SegmentationCommand) => readonly SegmentationResponse[];

export const OUTLINE: Coordinates[] = [
  [100, 100],
  [100, 500],
  [500, 500],
];

export function answerEveryTarget({ id, targets }: SegmentationCommand): SegmentationResponse[] {
  return targets.map(() => ({ kind: "outline", id, outline: OUTLINE }));
}

export function createFakeWorker(answer: FakeAnswer = () => []): FakeWorker {
  const messages = new EventTarget();
  const commands: SegmentationCommand[] = [];
  let isTerminated = false;

  function send(data: SegmentationResponse): void {
    messages.dispatchEvent(new MessageEvent("message", { data }));
  }

  return {
    commands,
    send,
    postMessage: (command) => {
      commands.push(command);

      for (const response of answer(command)) {
        queueMicrotask(() => send(response));
      }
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
