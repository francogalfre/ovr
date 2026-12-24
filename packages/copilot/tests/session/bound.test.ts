import { describe, expect, test } from "bun:test";

import { answerOnLiveCamera } from "@ovr/copilot/session/bound";

function createCamera(isStarting: boolean) {
  const camera = {
    generation: 1,
    readCameraGeneration: () => camera.generation,
    isCameraStarting: () => isStarting,
  };

  return camera;
}

describe("answerOnLiveCamera", () => {
  test("refuses a camera tool while the camera is switching", async () => {
    let answered = 0;

    const output = await answerOnLiveCamera({
      toolName: "overlay",
      camera: createCamera(true),
      answer: async () => ({ drawn: (answered += 1) }),
    });

    expect(output).toMatchObject({ error: expect.stringContaining("still starting") });
    expect(answered).toBe(0);
  });

  test("lets a diagram through while the camera is switching", async () => {
    const output = await answerOnLiveCamera({
      toolName: "diagram",
      camera: createCamera(true),
      answer: async () => ({ drawn: 1 }),
    });

    expect(output).toEqual({ drawn: 1 });
  });

  test("discards an answer when the camera changed meanwhile", async () => {
    const camera = createCamera(false);

    const output = await answerOnLiveCamera({
      toolName: "overlay",
      camera,
      answer: async () => ({ drawn: (camera.generation += 1) }),
    });

    expect(output).toMatchObject({ error: expect.stringContaining("camera changed") });
  });
});
