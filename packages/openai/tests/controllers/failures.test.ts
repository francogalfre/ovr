import { describe, expect, test } from "bun:test";

import type { JsonObject } from "@ovr/contracts/live/contract";

import { connectHarness, createHarness, installFakeWebRtc } from "@tests/fakes/session";

const peers = installFakeWebRtc();

async function receive(event: JsonObject): Promise<string[]> {
  const harness = createHarness(peers);
  const { channel } = await connectHarness(harness);

  channel.receive(event);

  return harness.recorded;
}

describe("failures after the session started", () => {
  test("reports an expired session instead of a silent close", async () => {
    const recorded = await receive({
      type: "session.closed",
      event_id: "evt_closed_001",
      reason: "expired",
      usage: { seconds: 7200 },
    });

    expect(recorded).toEqual([
      "usage:7200",
      "error:OpenAI Live session reached its time limit (session_expired)",
      "closed",
    ]);
  });

  test("ends the session when the delegated model cannot be used", async () => {
    const recorded = await receive({
      type: "error",
      event_id: "event_error",
      error: {
        type: "invalid_request_error",
        code: "responses_validation_failed",
        message: "The model gpt-6-luna does not exist or you do not have access to it.",
      },
    });

    expect(recorded[0]).toContain("model_unavailable");
    expect(recorded.at(-1)).toBe("closed");
  });

  test("ends the session when the delegated response runs out of credit", async () => {
    const recorded = await receive({
      type: "response.event",
      delegation_id: "item_1",
      event: {
        type: "response.failed",
        response: { id: "resp_1", error: { code: "insufficient_quota", message: "" } },
      },
    });

    expect(recorded[0]).toContain("no_credit");
  });

  test("keeps talking after a rejected command", async () => {
    const recorded = await receive({
      type: "error",
      event_id: "event_error",
      error: { type: "invalid_request_error", code: "immutable_field_update", message: "" },
    });

    expect(recorded).toEqual([]);
  });
});
