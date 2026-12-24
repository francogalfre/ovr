import { describe, expect, test } from "bun:test";

import { HandsArgumentsSchema } from "@ovr/contracts/hands/schema";
import { StoredTaskSchema } from "@ovr/contracts/memory/schema";

describe("hands arguments", () => {
  test("need only a target and a movement", () => {
    const parsed = HandsArgumentsSchema.parse({ hands: [{ target: "lid", movement: "open" }] });

    expect(parsed.order).toBe("together");
    expect(parsed.hands[0]).toMatchObject({ hand: "right", turns: 1, direction: "up" });
  });

  test("give the second hand the other side", () => {
    const parsed = HandsArgumentsSchema.parse({
      hands: [
        { target: "jar", movement: "hold", hand: "left" },
        { target: "lid", movement: "turn" },
      ],
    });

    expect(parsed.hands.map(({ hand }) => hand)).toEqual(["left", "right"]);
  });

  test("replace a direction the movement does not have", () => {
    const parsed = HandsArgumentsSchema.parse({
      hands: [{ target: "knob", movement: "turn", direction: "up", turns: 9 }],
    });

    expect(parsed.hands[0]).toMatchObject({ direction: "clockwise", turns: 3 });
  });

  test("refuse a call with no usable hand", () => {
    expect(HandsArgumentsSchema.safeParse({ hands: [{ target: "knob" }] }).success).toBe(false);
  });
});

describe("a task step with hands", () => {
  test("survives storage", () => {
    const step = {
      say: "Open it",
      draw: [{ name: "lid", movement: "open", direction: "up" } as const],
      errors: [],
    };
    const stored = StoredTaskSchema.parse({
      task: { title: "Jar", items: [], steps: [step] },
      stepIndex: 0,
    });

    expect(stored.task.steps[0]?.draw).toMatchObject(step.draw);
  });
});

describe("hands in sequence", () => {
  test("keep the side of the first hand", () => {
    const parsed = HandsArgumentsSchema.parse({
      order: "sequence",
      hands: [
        { target: "lid", movement: "turn" },
        { target: "lid", movement: "open" },
      ],
    });

    expect(parsed.hands.map(({ hand }) => hand)).toEqual(["right", "right"]);
  });
});
