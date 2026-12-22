import { describe, expect, test } from "bun:test";
import { z } from "zod";

import { createConnection, createHarness } from "@tests/controllers/session/fakes";
import { createCapturedLogger } from "@tests/logger";

function createFakeAudioElement(play: () => Promise<void>): HTMLAudioElement {
  return z.custom<HTMLAudioElement>(() => true).parse({ srcObject: null, play });
}

function createTrackEvent(stream: MediaStream): Event {
  const event = new Event("track");
  Object.defineProperty(event, "streams", { value: [stream] });

  return event;
}

describe("Gemini Live recoverable failures", () => {
  test("logs a failed send without its payload and sends it on the next flush", async () => {
    const captured = createCapturedLogger();
    const harness = createHarness({ logger: captured.logger });
    await harness.session.connect(createConnection());

    const channel = harness.peers[0]?.dataChannel;

    if (channel === undefined) {
      throw new Error("The fake peer has no data channel");
    }

    const send = channel.send.bind(channel);
    channel.send = () => {
      throw new Error("secret payload");
    };
    harness.session.addContext("Private context");
    channel.send = send;
    channel.open();

    expect(captured.findEvent("gemini.event.send_failed")).toMatchObject({ level: "warn" });
    expect(JSON.stringify(captured.findEvent("gemini.event.send_failed"))).not.toContain("secret");
    expect(channel.sent.at(-1)).toEqual({
      event_type: "input",
      content: [{ type: "text", text: "Private context" }],
    });

    harness.session.close();
    channel.receive({ event_type: "interaction.completed" });
  });

  test("logs audio playback that the browser rejects", async () => {
    const captured = createCapturedLogger();
    const harness = createHarness({ logger: captured.logger });
    const audioElement = createFakeAudioElement(() => Promise.reject(new Error("blocked")));
    await harness.session.connect({ ...createConnection(), audioElement });

    harness.peers[0]?.dispatchEvent(createTrackEvent(new MediaStream([])));
    await new Promise((resolve) => setTimeout(resolve, 0));

    expect(captured.findEvent("gemini.audio.play.failed")).toMatchObject({ level: "warn" });

    harness.session.close();
    harness.peers[0]?.dataChannel.receive({ event_type: "interaction.completed" });
  });

  test("ignores a late audio track from a replaced peer", async () => {
    const harness = createHarness();
    const audioElement = createFakeAudioElement(() => Promise.resolve());
    await harness.session.connect({ ...createConnection(), audioElement });

    harness.peers[0]?.dataChannel.receive({ event_type: "interaction.requires_reconnection" });
    await new Promise((resolve) => setTimeout(resolve, 0));

    const currentStream = new MediaStream([]);
    harness.peers[1]?.dispatchEvent(createTrackEvent(currentStream));
    harness.peers[0]?.dispatchEvent(createTrackEvent(new MediaStream([])));

    expect(harness.peers).toHaveLength(2);
    expect(audioElement.srcObject).toBe(currentStream);

    harness.session.close();
    harness.peers[1]?.dataChannel.receive({ event_type: "interaction.completed" });
  });
});
