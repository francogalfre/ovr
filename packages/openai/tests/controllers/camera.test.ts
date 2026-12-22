import { describe, expect, test } from "bun:test";

import { connectHarness, createHarness, installFakeWebRtc } from "@tests/fakes/session";
import { createFakeTrack } from "@tests/fakes/track";
import { waitFor } from "@tests/fakes/wait";

const peers = installFakeWebRtc();

describe("setCamera", () => {
  test("replaces the sender track and tells the model when sharing stops and resumes", async () => {
    const harness = createHarness(peers);
    const { peer, channel, camera } = await connectHarness(harness);
    const nextCamera = createFakeTrack("video");

    harness.session.setCamera(null);
    await waitFor(() => channel.sent.length === 1);
    harness.session.setCamera(nextCamera);
    await waitFor(() => channel.sent.length === 2);

    expect(peer.cameraSender.replaced).toEqual([camera, null, nextCamera]);
    expect(channel.sent[0]).toMatchObject({
      type: "session.instructions.append",
      delegation_id: null,
      content: expect.stringContaining("The camera is off"),
    });
    expect(channel.sent[1]).toMatchObject({
      content: expect.stringContaining("Don't announce"),
    });
    expect(channel.sent[0]?.["event_id"]).not.toBe(channel.sent[1]?.["event_id"]);
  });

  test("sends the new track without an instruction when sharing continues", async () => {
    const harness = createHarness(peers);
    const { peer, channel, camera } = await connectHarness(harness);
    const nextCamera = createFakeTrack("video");

    harness.session.setCamera(nextCamera);
    await Bun.sleep(5);

    expect(peer.cameraSender.replaced).toEqual([camera, nextCamera]);
    expect(channel.sent).toEqual([]);
  });
});
