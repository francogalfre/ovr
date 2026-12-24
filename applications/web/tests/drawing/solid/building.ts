import { BOX_PIECE } from "@ovr/drawing/tests/solid/fakes";
import type { ToolDependencies } from "@ovr/copilot/tools/schema";
import { answerToolCall } from "@ovr/copilot/tools/dispatch";

import { ANSWER_WITHIN_IN_MILLISECONDS } from "@/drawing/solid/tool";
import { createToolHarness } from "@tests/session/harness";

export function createSceneBoard() {
  const requests = new Map<string, PromiseWithResolvers<(typeof BOX_PIECE)[]>>();
  const names: string[] = [];

  return {
    names,
    findScene: ({ name }: { name: string }) => {
      const request = Promise.withResolvers<(typeof BOX_PIECE)[]>();

      names.push(name);
      requests.set(name, request);

      return request.promise;
    },
    build: (name: string) => requests.get(name)?.resolve([BOX_PIECE]),
    fail: (name: string, message: string) => requests.get(name)?.reject(new Error(message)),
  };
}

export function startShow(overrides: Partial<ToolDependencies> = {}) {
  const notices: string[] = [];
  const answerTime = Promise.withResolvers<void>();
  let callCount = 0;
  const harness = createToolHarness({
    solidClock: {
      now: () => 0,
      wait: (milliseconds) =>
        milliseconds === ANSWER_WITHIN_IN_MILLISECONDS
          ? answerTime.promise
          : Promise.withResolvers<void>().promise,
    },
    showNotice: (text) => notices.push(text),
    ...overrides,
  });

  function show(objects: object[]) {
    callCount += 1;

    return answerToolCall(
      {
        callId: `call-${callCount}`,
        name: "object",
        arguments: JSON.parse(JSON.stringify({ objects })),
      },
      harness.dependencies,
    );
  }

  const listTargets = () => harness.drawingStore.getDrawings().map((e) => e.drawing.target);

  return { harness, notices, show, listTargets, answerNow: () => answerTime.resolve() };
}
