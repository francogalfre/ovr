import { describe, expect, test } from "bun:test";

import { buildAppendEvents } from "@ovr/openai/events/append";
import { OPENAI_APPEND_CHARACTER_LIMIT } from "@ovr/openai/limits";

describe("buildAppendEvents", () => {
  test("splits long context without losing text and gives each part its own id", () => {
    const content = "screw ".repeat(300);

    const events = buildAppendEvents("session.thinking.append", content);

    expect(events.length).toBeGreaterThan(1);
    expect(events.map((event) => event["content"]).join("")).toBe(content);
    expect(new Set(events.map((event) => event["event_id"])).size).toBe(events.length);

    for (const event of events) {
      expect(event["delegation_id"]).toBeNull();
      expect(String(event["content"]).length).toBeLessThanOrEqual(OPENAI_APPEND_CHARACTER_LIMIT);
    }
  });
});
