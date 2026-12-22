import { describe, expect, test } from "bun:test";

import { isShowingLiveVideo } from "@/camera/live";
import type { LiveVideoTrack } from "@/camera/schema";

function createSource(track: LiveVideoTrack) {
  return { srcObject: { getVideoTracks: () => [track] } };
}

describe("isShowingLiveVideo", () => {
  test("is true while the camera track is live", () => {
    expect(isShowingLiveVideo(createSource({ readyState: "live", muted: false }))).toBe(true);
  });

  test.each([
    { readyState: "ended", muted: false },
    { readyState: "live", muted: true },
  ] as const)("is false when the last picture is frozen %#", (track) => {
    expect(isShowingLiveVideo(createSource(track))).toBe(false);
  });

  test("is false without a camera", () => {
    expect(isShowingLiveVideo(null)).toBe(false);
    expect(isShowingLiveVideo({ srcObject: null })).toBe(false);
  });
});
