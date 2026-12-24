import { describe, expect, test } from "bun:test";

import { handleOverlayToolCall } from "@ovr/drawing/overlay/tool";

import { createHarness, pointFound } from "@ovr/drawing/tests/overlay/harness";

const FOUND = [
  pointFound("pliers", 200, 200),
  pointFound("cutter", 400, 400),
  pointFound("hammer", 600, 600),
];

function createMarking() {
  const harness = createHarness({ found: FOUND });
  let callCount = 0;

  async function mark(items: readonly Record<string, string>[]) {
    callCount += 1;

    await handleOverlayToolCall(
      { callId: `call-${callCount}`, name: "overlay", arguments: { items: [...items] } },
      harness.dependencies,
    );
  }

  function listInks(): string[] {
    return harness.drawingStore
      .getDrawings()
      .map(({ drawing }) => `${drawing.kind} ${drawing.target} ${drawing.color ?? "white"}`);
  }

  return { mark, listInks };
}

describe("mark inks", () => {
  test("gives each object of one call its own ink, white first", async () => {
    const { mark, listInks } = createMarking();

    await mark([
      { kind: "ring", target: "pliers" },
      { kind: "ring", target: "cutter" },
      { kind: "ring", target: "hammer" },
    ]);

    expect(listInks()).toEqual(["ring pliers white", "ring cutter yellow", "ring hammer blue"]);
  });

  test("does not repeat an ink that is already on screen", async () => {
    const { mark, listInks } = createMarking();

    await mark([{ kind: "ring", target: "pliers" }]);
    await mark([{ kind: "ring", target: "cutter" }]);

    expect(listInks()).toEqual(["ring pliers white", "ring cutter yellow"]);
  });

  test("uses one ink for every mark of an object", async () => {
    const { mark, listInks } = createMarking();

    await mark([{ kind: "ring", target: "pliers" }]);
    await mark([
      { kind: "ring", target: "cutter" },
      { kind: "label", target: "cutter", text: "Cutter" },
    ]);

    expect(listInks()).toEqual(["ring pliers white", "ring cutter yellow", "label cutter yellow"]);
  });

  test("draws the ink the user asks for and replaces the earlier mark", async () => {
    const { mark, listInks } = createMarking();

    await mark([{ kind: "ring", target: "pliers" }]);
    await mark([{ kind: "ring", target: "pliers", color: "green" }]);

    expect(listInks()).toEqual(["ring pliers green"]);
  });

  test("gives the asked ink to the other marks of the same object", async () => {
    const { mark, listInks } = createMarking();

    await mark([
      { kind: "ring", target: "pliers" },
      { kind: "label", target: "pliers", text: "Pliers" },
      { kind: "ring", target: "cutter" },
    ]);
    await mark([{ kind: "ring", target: "pliers", color: "green" }]);

    expect(listInks()).toEqual(["label pliers green", "ring cutter yellow", "ring pliers green"]);
  });

  test("keeps red for errors when it chooses", async () => {
    const { mark, listInks } = createMarking();

    await mark([{ kind: "ring", target: "pliers", style: "error" }]);
    await mark([{ kind: "ring", target: "cutter", color: "purple" }]);

    expect(listInks()).toEqual(["ring pliers white", "ring cutter white"]);
  });
});
