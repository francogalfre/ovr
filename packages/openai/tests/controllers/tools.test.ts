import { describe, expect, test } from "bun:test";

import type { JsonObject } from "@ovr/contracts/live/contract";

import { connectHarness, createHarness, installFakeWebRtc } from "@tests/fakes/session";

const peers = installFakeWebRtc();

function envelope(event: JsonObject): JsonObject {
  return { type: "response.event", delegation_id: "item_1", event };
}

function functionCall(callId: string, serializedArguments = "{}"): JsonObject {
  return envelope({
    type: "response.output_item.done",
    item: {
      type: "function_call",
      call_id: callId,
      name: "overlay",
      arguments: serializedArguments,
    },
  });
}

function created(): JsonObject {
  return envelope({ type: "response.created", response: { id: "resp_1" } });
}

function completed(): JsonObject {
  return envelope({ type: "response.completed", response: { id: "resp_1", output: [] } });
}

describe("delegated tool calls", () => {
  test("continues once after every call of the response has a result", async () => {
    const harness = createHarness(peers);
    const { channel } = await connectHarness(harness);

    channel.receive(created());
    channel.receive(functionCall("call_1"));
    channel.receive(functionCall("call_2"));
    harness.session.respondToTool("call_1", { isDrawn: true });
    channel.receive(completed());

    expect(channel.sent.map((event) => event["type"])).toEqual(["response.item.create"]);

    harness.session.respondToTool("call_2", { isDrawn: true });
    harness.session.respondToTool("call_2", { isDrawn: true });

    expect(channel.sent.map((event) => event["type"])).toEqual([
      "response.item.create",
      "response.item.create",
      "response.create",
    ]);
    expect(channel.sent[0]?.["item"]).toEqual({
      type: "function_call_output",
      call_id: "call_1",
      output: JSON.stringify({ isDrawn: true }),
    });
    expect(harness.recorded).toEqual(["tool:call_1", "tool:call_2"]);
  });

  test("waits for the response to finish before continuing", async () => {
    const harness = createHarness(peers);
    const { channel } = await connectHarness(harness);

    channel.receive(created());
    channel.receive(functionCall("call_1"));
    harness.session.respondToTool("call_1", {});

    expect(channel.sent).toHaveLength(1);

    channel.receive(completed());

    expect(channel.sent.at(-1)).toMatchObject({ type: "response.create" });
  });

  test("answers malformed arguments itself", async () => {
    const harness = createHarness(peers);
    const { channel } = await connectHarness(harness);

    channel.receive(created());
    channel.receive(functionCall("call_1", "{"));
    channel.receive(completed());

    expect(channel.sent.map((event) => event["type"])).toEqual([
      "response.item.create",
      "response.create",
    ]);
    expect(harness.recorded).toEqual([]);
  });
});
