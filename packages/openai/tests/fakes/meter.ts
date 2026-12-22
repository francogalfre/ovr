import type { AudioLevelMeter } from "@ovr/openai/peer/schema";

export type FakeMeter = AudioLevelMeter & {
  level: number;
  isClosed: boolean;
};

export function createFakeMeter(): FakeMeter {
  const meter: FakeMeter = {
    level: 0,
    isClosed: false,
    readLevel: () => meter.level,
    close() {
      meter.isClosed = true;
    },
  };

  return meter;
}
