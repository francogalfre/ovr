import { describe, expect, test } from "bun:test";
import { Group } from "three";

import type { ToolDependencies } from "@/tools/schema";
import { answerToolCall } from "@/tools/dispatch";
import { PENDING_STROKES, PENDING_TEXT } from "@/solid/signs";

import { BOX_PIECE, createToolCall, createToolHarness } from "@tests/tools/fakes";

const FRAME = {
  width: 8,
  height: 8,
  pixels: Uint8Array.from({ length: 64 }, (_, index) => (index % 2 ? 200 : 40)),
};

function show(objects: object[], overrides: Partial<ToolDependencies> = {}) {
  const harness = createToolHarness({ captureReference: () => FRAME, ...overrides });
  const call = createToolCall("object", JSON.parse(JSON.stringify({ objects })));

  return { harness, output: answerToolCall(call, harness.dependencies) };
}

function listFigureStrokes(harness: ReturnType<typeof createToolHarness>) {
  return harness.drawingStore.getDrawings().map(({ drawing }) => {
    const figure = drawing.kind === "figure" ? drawing.figures[0] : undefined;

    return figure?.kind === "sketch" ? figure.strokes : null;
  });
}

describe("waiting for an object", () => {
  test("shows a sign that goes away when the object arrives", async () => {
    const scene = Promise.withResolvers<(typeof BOX_PIECE)[]>();
    const { harness, output } = show([{ name: "a drill" }], { findScene: () => scene.promise });

    await Bun.sleep(1);
    expect(listFigureStrokes(harness)).toEqual([PENDING_STROKES]);

    scene.resolve([BOX_PIECE]);
    await output;
    expect(listFigureStrokes(harness)).toEqual([[]]);
  });

  test("shows each object as soon as it is ready", async () => {
    const slow = Promise.withResolvers<(typeof BOX_PIECE)[]>();
    const names: string[] = [];
    const { harness, output } = show([{ name: "a drill" }, { name: "a lamp" }], {
      findScene: async ({ name }) => {
        names.push(name);

        return name === "a lamp" ? [BOX_PIECE] : slow.promise;
      },
    });

    await Bun.sleep(1);
    expect(names).toEqual(["a drill", "a lamp"]);
    expect(harness.dependencies.solidStore.listSolidIds()).toEqual(["call-1-object-2"]);

    slow.resolve([BOX_PIECE]);
    await output;
    expect(harness.dependencies.solidStore.listSolidIds()).toHaveLength(2);
  });

  test("removes the sign when nothing can be drawn", async () => {
    const { harness, output } = show([{ name: "a drill" }], {
      findScene: async () => {
        throw new Error("no");
      },
      findSketch: async () => {
        throw new Error("no");
      },
    });

    await output;
    expect(harness.drawingStore.getDrawings()).toEqual([]);
  });

  test("marks the target while it waits", async () => {
    const scene = Promise.withResolvers<(typeof BOX_PIECE)[]>();
    const { harness, output } = show([{ name: "a drill", target: "board", label: "Drill" }], {
      findScene: () => scene.promise,
      findPoints: async () => ({ found: [{ label: "board", point: [500, 500], confidence: 1 }] }),
    });
    const texts = () =>
      harness.drawingStore
        .getDrawings()
        .map(({ drawing }) => (drawing.kind === "label" ? drawing.text : null));

    await Bun.sleep(5);
    expect(texts()).toEqual([PENDING_TEXT]);

    scene.resolve([BOX_PIECE]);
    await output;
    expect(texts()).toEqual(["Drill"]);
  });
});

describe("reference picture", () => {
  test("goes only with the object the user shows", async () => {
    const images: (string | null)[] = [];
    const { output } = show([{ name: "a mug", fromCamera: true }, { name: "tomato" }], {
      findScene: async ({ image }) => {
        images.push(image);

        return [BOX_PIECE];
      },
    });

    await output;
    expect(images).toHaveLength(1);
    expect(images[0]).toBeString();
  });

  test("builds the thing instead of a ready model when the user shows it", async () => {
    const sources: string[] = [];
    const { output } = show([{ name: "tomato", fromCamera: true }], {
      buildSolid: async (source) => {
        sources.push(source.kind);

        return new Group();
      },
    });

    await output;
    expect(sources).toEqual(["pieces"]);
  });

  test("takes no picture with the camera off and says why", async () => {
    const images: (string | null)[] = [];
    const { output } = show([{ name: "a mug", fromCamera: true }], {
      isCameraLive: () => false,
      findScene: async ({ image }) => {
        images.push(image);

        return [BOX_PIECE];
      },
    });

    expect(await output).toMatchObject({
      reason: "built from the name only, because the camera is off or not ready",
    });
    expect(images).toEqual([null]);
  });

  test("takes no picture while the app is hidden", async () => {
    const images: (string | null)[] = [];
    const { output } = show([{ name: "a mug", fromCamera: true }], {
      isPageHidden: () => true,
      findScene: async ({ image }) => {
        images.push(image);

        return [BOX_PIECE];
      },
    });

    await output;
    expect(images).toEqual([null]);
  });
});
