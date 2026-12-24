import { describe, expect, test } from "bun:test";

import { NOOP_LOGGER } from "@ovr/observability/logger";
import { unlockAudioPlayback } from "@ovr/copilot/audio/unlock";
import { watchVoice } from "@ovr/copilot/audio/voice";

function readEmptySource(): string | null {
  return null;
}

describe("unlockAudioPlayback", () => {
  test("plays a silent source on the element in the same turn as the tap", () => {
    const played: (string | null)[] = [];
    const audio = {
      srcObject: readEmptySource(),
      play: async () => {
        played.push(audio.srcObject);
      },
    };
    let isResumed = false;

    unlockAudioPlayback({
      audio,
      context: {
        resume: async () => {
          isResumed = true;
        },
        createMediaStreamDestination: () => ({ stream: "silence" }),
      },
      logger: NOOP_LOGGER,
    });

    expect(played).toEqual(["silence"]);
    expect(isResumed).toBe(true);
  });
});

describe("watchVoice", () => {
  test("reports speech only after consecutive loud readings and stops cleanly", () => {
    const levels = [0.1, 0, 0.1, 0.1];
    const counts = { spoken: 0, closed: 0, cancelled: 0 };
    const scheduler = { poll: () => {} };

    const stop = watchVoice({
      meter: {
        readLevel: () => levels.shift() ?? 0,
        close: () => {
          counts.closed += 1;
        },
      },
      schedule: (scheduled) => {
        scheduler.poll = scheduled;

        return () => {
          counts.cancelled += 1;
        };
      },
      onSpeech: () => {
        counts.spoken += 1;
      },
    });

    scheduler.poll();
    scheduler.poll();
    scheduler.poll();
    expect(counts.spoken).toBe(0);

    scheduler.poll();
    stop();

    expect(counts).toEqual({ spoken: 1, closed: 1, cancelled: 1 });
  });
});
