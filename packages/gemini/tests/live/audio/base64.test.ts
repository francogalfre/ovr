import { describe, expect, test } from "bun:test";

import { decodeBase64, encodeBase64 } from "@ovr/gemini/live/audio/base64";

describe("base64", () => {
  test("encodes bytes to base64", () => {
    expect(encodeBase64(Uint8Array.from([0, 1, 254, 255]))).toBe("AAH+/w==");
  });

  test("round trips bytes", () => {
    const bytes = Uint8Array.from([0, 1, 2, 127, 128, 255]);

    expect(Array.from(decodeBase64(encodeBase64(bytes)))).toEqual(Array.from(bytes));
  });
});
