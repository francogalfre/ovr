import { describe, expect, test } from "bun:test";

import { answerCommand } from "@ovr/vision/contour/respond";
import type { OutlineTarget, SegmentationResponse } from "@ovr/vision/contour/schema";

import { OUTLINE } from "@ovr/vision/tests/contour/worker";

const TARGET: OutlineTarget = { box: [100, 100, 500, 500], point: [300, 300] };

const COMMAND = {
  id: 1,
  image: "frame",
  targets: [TARGET, TARGET],
  kind: "outline",
  useModel: true,
} as const;

function createTools(failingCut: number | null) {
  const replies: SegmentationResponse[] = [];
  let cutCount = 0;
  let closeCount = 0;
  const tools = {
    decodePicture: async () => ({
      close: () => {
        closeCount += 1;
      },
    }),
    cutTarget: () => {
      if (cutCount === failingCut) {
        throw new Error("no canvas");
      }

      cutCount += 1;

      return { outline: OUTLINE };
    },
    reply: (response: SegmentationResponse) => replies.push(response),
  };

  return { replies, tools, countCloses: () => closeCount };
}

describe("answerCommand", () => {
  test("replies with one outline at a time and drops the picture", async () => {
    const { replies, tools, countCloses } = createTools(null);

    await answerCommand(COMMAND, tools);

    expect(replies).toEqual([
      { kind: "outline", id: 1, outline: OUTLINE },
      { kind: "outline", id: 1, outline: OUTLINE },
    ]);
    expect(countCloses()).toBe(1);
  });

  test("says so at once when a cut throws, and still drops the picture", async () => {
    const { replies, tools, countCloses } = createTools(1);

    await answerCommand(COMMAND, tools);

    expect(replies.at(-1)).toEqual({ kind: "failed", id: 1 });
    expect(replies).toHaveLength(2);
    expect(countCloses()).toBe(1);
  });

  test("says so when the picture cannot be decoded", async () => {
    const { replies, tools } = createTools(null);

    await answerCommand(COMMAND, {
      ...tools,
      decodePicture: () => Promise.reject(new Error("bad image")),
    });

    expect(replies).toEqual([{ kind: "failed", id: 1 }]);
  });

  test("passes on why a correction could not be compared yet", async () => {
    const { replies, tools } = createTools(null);

    await answerCommand(
      { ...COMMAND, kind: "correction", targets: [TARGET] },
      { ...tools, cutTarget: () => ({ outline: null, reason: "pending" }) },
    );

    expect(replies).toEqual([{ kind: "outline", id: 1, outline: null, reason: "pending" }]);
  });
});
