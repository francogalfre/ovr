import type { SceneQueue } from "@ovr/drawing/solid/schema";

export function createSceneQueue(maximumRunningCount: number): SceneQueue {
  const waiting: (() => void)[] = [];
  let runningCount = 0;

  async function takeTurn(): Promise<void> {
    if (runningCount < maximumRunningCount) {
      runningCount += 1;
      return;
    }

    await new Promise<void>((resolve) => {
      waiting.push(resolve);
    });
  }

  function passTurn(): void {
    const next = waiting.shift();

    if (next === undefined) {
      runningCount -= 1;
      return;
    }

    next();
  }

  return async (work) => {
    await takeTurn();

    try {
      return await work();
    } finally {
      passTurn();
    }
  };
}
