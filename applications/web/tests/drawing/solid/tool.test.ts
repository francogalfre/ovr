import { describe, expect, test } from "bun:test";

import { Group } from "three";

import type { ToolDependencies } from "@ovr/copilot/tools/schema";
import { answerToolCall } from "@ovr/copilot/tools/dispatch";
import { createToolCall } from "@ovr/copilot/tests/tools/fakes";

import { createToolHarness } from "@tests/session/harness";

function show(objects: object[], overrides: Partial<ToolDependencies> = {}) {
  const harness = createToolHarness(overrides);
  const call = createToolCall("object", JSON.parse(JSON.stringify({ objects })));

  return { harness, output: answerToolCall(call, harness.dependencies) };
}

function failingScene(): never {
  throw new Error("Scene answer is malformed");
}

describe("answerObjectToolCall", () => {
  test("shows a ready model without asking the answer model", async () => {
    const { harness, output } = show([{ name: "a tomato", emoji: "🍅", label: "Tomato" }], {
      findScene: async () => failingScene(),
    });

    expect(await output).toEqual({ shown: ["a tomato"], sketched: [], missing: [], notSeen: [] });
    expect(harness.dependencies.solidStore.findSolid("call-1-object-1")).toBeDefined();
    expect(harness.sketchRequests).toHaveLength(0);
  });

  test("builds an object without a ready model from pieces", async () => {
    const sources: string[] = [];
    const { output } = show([{ name: "a screwdriver" }], {
      buildSolid: async (source) => {
        sources.push(source.kind);

        return new Group();
      },
    });

    expect(await output).toMatchObject({ shown: ["a screwdriver"] });
    expect(sources).toEqual(["pieces"]);
  });

  test("falls back to a sketch and says why", async () => {
    const { harness, output } = show([{ name: "a bicycle" }], {
      findScene: async () => failingScene(),
    });

    expect(await output).toMatchObject({
      shown: [],
      sketched: ["a bicycle"],
      reason: "Scene answer is malformed",
    });
    expect(harness.dependencies.solidStore.listSolidIds()).toEqual([]);
    expect(harness.sketchRequests).toHaveLength(1);
  });

  test("sketches everything on a device without 3D", async () => {
    const { output } = show([{ name: "a tomato", emoji: "🍅" }], {
      checkSolidSupport: () => {
        throw new Error("3D does not work on this device");
      },
      findScene: async () => failingScene(),
    });

    expect(await output).toMatchObject({
      sketched: ["a tomato"],
      reason: "3D does not work on this device",
    });
  });

  test("reports an error when neither way works", async () => {
    const { output } = show([{ name: "a bicycle" }], {
      findScene: async () => failingScene(),
      findSketch: async () => failingScene(),
    });

    expect(await output).toHaveProperty("error");
  });

  test("replaces the previous picture but not an object on a target", async () => {
    const { harness, output } = show([{ name: "a tomato", emoji: "🍅", target: "board" }]);

    await output;
    await answerToolCall(
      { callId: "call-2", name: "object", arguments: { objects: ["a cup"] } },
      harness.dependencies,
    );
    await answerToolCall(
      { callId: "call-3", name: "object", arguments: { objects: ["a jar"] } },
      harness.dependencies,
    );

    const targets = harness.drawingStore.getDrawings().map((entry) => entry.drawing.target);

    expect(targets).toContain("a jar");
    expect(targets).not.toContain("a cup");
  });
});
