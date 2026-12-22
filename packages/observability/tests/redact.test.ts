import { describe, expect, test } from "bun:test";

import {
  redactError,
  redactFields,
  redactText,
  redactUrl,
  REDACTED_BASE64_VALUE,
  REDACTED_MEDIA_VALUE,
  REDACTED_SDP_VALUE,
  REDACTED_SECRET_VALUE,
} from "@ovr/observability/redact";

const GOOGLE_KEY = "AIzaSyA1234567890abcdefghijklmnopqrstuv";
const IMAGE_BASE64 = `${"/9j/".repeat(1)}${"A".repeat(80)}`;

describe("redactText", () => {
  test("removes Google API keys, bearer tokens and assigned secrets", () => {
    const text = redactText(
      `key=${GOOGLE_KEY} Authorization: Bearer eyJhbGciOiJIUzI1NiJ9.eyJzdWIiOiIxIn0.signature api_key=abc123`,
    );

    expect(text).not.toContain(GOOGLE_KEY);
    expect(text).not.toContain("Bearer eyJ");
    expect(text).not.toContain("abc123");
    expect(text).toContain(REDACTED_SECRET_VALUE);
  });

  test("removes Gemini authorization keys", () => {
    const authorizationKey = "AQ.Ab8RN6Kexample_authorization-key1234567890";

    expect(redactText(`key ${authorizationKey} rejected`)).toBe(
      `key ${REDACTED_SECRET_VALUE} rejected`,
    );
  });

  test("removes a whole key that carries a dot in its tail", () => {
    const dottedKey = "AQ.Ab8RN6Kexample.authorization-key1234567890";

    expect(redactText(`key ${dottedKey}`)).toBe(`key ${REDACTED_SECRET_VALUE}`);
  });

  test("removes configured secret values even when they have no key shape", () => {
    const text = redactText("request failed for user-secret-value", ["user-secret-value"]);

    expect(text).not.toContain("user-secret-value");
    expect(text).toContain(REDACTED_SECRET_VALUE);
  });

  test("removes data URLs and long base64 media", () => {
    const text = redactText(`data:image/jpeg;base64,${"A".repeat(80)} and ${IMAGE_BASE64}`);

    expect(text).not.toContain("base64,");
    expect(text).not.toContain("A".repeat(64));
    expect(text).toContain(REDACTED_MEDIA_VALUE);
    expect(text).toContain(REDACTED_BASE64_VALUE);
  });

  test("removes SDP offers and answers including candidates", () => {
    const offer =
      "v=0\r\no=- 1 2 IN IP4 127.0.0.1\r\ns=-\r\na=candidate:1 1 udp 1 127.0.0.1 9 typ host";
    const answer = "v=0\r\no=- 3 4 IN IP4 127.0.0.1\r\nm=audio 9 UDP/TLS/RTP/SAVPF 111";

    expect(redactText(offer)).toBe(REDACTED_SDP_VALUE);
    expect(redactText(answer)).toBe(REDACTED_SDP_VALUE);
    expect(redactText("failed to apply a=ice-ufrag:abc")).toBe(REDACTED_SDP_VALUE);
  });

  test("removes media from embedded JSON-like text", () => {
    const text = redactText('{"image": "AAAA", "inlineData": "BBBB"}');

    expect(text).not.toContain("AAAA");
    expect(text).not.toContain("BBBB");
    expect(text).toContain(REDACTED_MEDIA_VALUE);
  });
});

describe("redactUrl", () => {
  test("removes credentials and sensitive query parameters while keeping the path", () => {
    const redacted = redactUrl(
      "https://user:pass@example.com/v1/models/gemini:generateContent?key=top-secret&alt=json&token=abc",
    );

    expect(redacted).not.toContain("user");
    expect(redacted).not.toContain("pass");
    expect(redacted).not.toContain("top-secret");
    expect(redacted).not.toContain("abc");
    expect(redacted).toContain("https://");
    expect(redacted).toContain("/v1/models/gemini:generateContent");
    expect(redacted).toContain("alt=json");
    expect(redacted).toContain("key=");
    expect(redacted).toContain("redacted");
  });

  test("redacts secrets inside otherwise safe query values", () => {
    const redacted = redactUrl(`https://example.com/hook?note=${GOOGLE_KEY}`);

    expect(redacted).not.toContain(GOOGLE_KEY);
  });

  test("falls back to text redaction for an invalid URL", () => {
    const redacted = redactUrl(`not a url ${GOOGLE_KEY}`);

    expect(redacted).not.toContain(GOOGLE_KEY);
  });
});

describe("redactFields", () => {
  test("removes sensitive keys, media fields and errors recursively", () => {
    const redacted = redactFields({
      apiKey: "short-secret",
      headers: { authorization: "Bearer abc", "x-goog-api-key": "secret" },
      image: "AAAA",
      frame: "BBBB",
      sdp: "v=0",
      nested: { label: "screw", audio: "CCCC", token: "secret-token" },
      error: new Error(`failed with ${GOOGLE_KEY}`),
    });

    expect(redacted.apiKey).toBe(REDACTED_SECRET_VALUE);
    expect(redacted.headers).toEqual({
      authorization: REDACTED_SECRET_VALUE,
      "x-goog-api-key": REDACTED_SECRET_VALUE,
    });
    expect(redacted.image).toBe(REDACTED_MEDIA_VALUE);
    expect(redacted.frame).toBe(REDACTED_MEDIA_VALUE);
    expect(redacted.sdp).toBe(REDACTED_MEDIA_VALUE);
    expect(redacted.nested).toEqual({
      label: "screw",
      audio: REDACTED_MEDIA_VALUE,
      token: REDACTED_SECRET_VALUE,
    });
    expect(JSON.stringify(redacted.error)).not.toContain(GOOGLE_KEY);
  });

  test("keeps numeric token counts and trims deep structures", () => {
    const deep = {
      level: {
        level: {
          level: {
            level: { level: { level: { level: { level: { level: { value: "deep" } } } } } },
          },
        },
      },
    };
    const redacted = redactFields({ inputTokens: 12, totalTokens: 30, deep });

    expect(redacted.inputTokens).toBe(12);
    expect(redacted.totalTokens).toBe(30);
    expect(JSON.stringify(redacted.deep)).toContain("[truncated]");
  });
});

describe("redactError", () => {
  test("redacts secrets from the error name and message", () => {
    const error = new Error(`request failed with ${GOOGLE_KEY}`);
    const redacted = redactError(error);

    expect(redacted.name).toBe("Error");
    expect(String(redacted.message)).not.toContain(GOOGLE_KEY);
    expect(String(redacted.message)).toContain(REDACTED_SECRET_VALUE);
  });
});

describe("private memory", () => {
  test("never keeps a remembered fact", () => {
    const fields = redactFields({ arguments: { fact: "Has a drill" }, facts: ["Has a drill"] });

    expect(JSON.stringify(fields)).not.toContain("drill");
  });
});
