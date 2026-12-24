import { describe, expect, test } from "bun:test";

import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";

import { selectMemoryMessages } from "@ovr/ui/memory/messages";
import type { MemorySnapshot } from "@ovr/copilot/memory/schema";
import { EMPTY_SNAPSHOT } from "@ovr/copilot/memory/snapshot";
import { StoredMemory } from "@ovr/ui/memory/stored";

const messages = selectMemoryMessages("en");
const noop = () => undefined;

function renderStored(changes: Partial<MemorySnapshot>): string {
  return renderToStaticMarkup(
    createElement(StoredMemory, {
      snapshot: { ...EMPTY_SNAPSHOT, ...changes },
      machine: null,
      messages,
      onDeleteFact: noop,
      onDeleteTask: noop,
    }),
  );
}

describe("StoredMemory", () => {
  test("says once that there is nothing yet", () => {
    expect(renderStored({}).split(messages.nothing)).toHaveLength(2);
  });

  test("does not claim it is empty when the stored memory could not be read", () => {
    expect(renderStored({ isSavedMemoryUnread: true })).toBe("");
  });

  test("does not claim it is empty when deleting it failed", () => {
    expect(renderStored({ hasEraseFailed: true })).toBe("");
  });

  test("shows a known profile", () => {
    expect(renderStored({ profile: { hand: "left" } })).toContain(messages.values.left);
  });
});
