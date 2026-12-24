import { describe, expect, test } from "bun:test";

import {
  INITIAL_SESSION_STATE,
  transitionSession,
  type SessionEvent,
  type SessionState,
} from "@ovr/copilot/session/machine";

type SessionTransition = {
  from: SessionState;
  event: SessionEvent;
  to: SessionState;
};

const VALID_TRANSITIONS: readonly SessionTransition[] = [
  { from: "idle", event: "start", to: "connecting" },
  { from: "error", event: "start", to: "connecting" },
  { from: "connecting", event: "connected", to: "listening" },
  { from: "listening", event: "speakingStarted", to: "speaking" },
  { from: "speaking", event: "speakingStopped", to: "listening" },
  { from: "speaking", event: "interrupted", to: "listening" },
  { from: "idle", event: "stop", to: "idle" },
  { from: "connecting", event: "stop", to: "idle" },
  { from: "listening", event: "stop", to: "idle" },
  { from: "speaking", event: "stop", to: "idle" },
  { from: "error", event: "stop", to: "idle" },
  { from: "idle", event: "error", to: "error" },
  { from: "connecting", event: "error", to: "error" },
  { from: "listening", event: "error", to: "error" },
  { from: "speaking", event: "error", to: "error" },
  { from: "error", event: "error", to: "error" },
];

const IGNORED_TRANSITIONS: readonly SessionTransition[] = [
  { from: "idle", event: "connected", to: "idle" },
  { from: "idle", event: "speakingStarted", to: "idle" },
  { from: "idle", event: "speakingStopped", to: "idle" },
  { from: "idle", event: "interrupted", to: "idle" },
  { from: "connecting", event: "start", to: "connecting" },
  { from: "connecting", event: "speakingStarted", to: "connecting" },
  { from: "connecting", event: "speakingStopped", to: "connecting" },
  { from: "connecting", event: "interrupted", to: "connecting" },
  { from: "listening", event: "start", to: "listening" },
  { from: "listening", event: "connected", to: "listening" },
  { from: "listening", event: "speakingStopped", to: "listening" },
  { from: "listening", event: "interrupted", to: "listening" },
  { from: "speaking", event: "start", to: "speaking" },
  { from: "speaking", event: "connected", to: "speaking" },
  { from: "speaking", event: "speakingStarted", to: "speaking" },
  { from: "error", event: "connected", to: "error" },
  { from: "error", event: "speakingStarted", to: "error" },
  { from: "error", event: "speakingStopped", to: "error" },
  { from: "error", event: "interrupted", to: "error" },
];

describe("session machine", () => {
  test("starts idle", () => {
    expect(INITIAL_SESSION_STATE).toBe("idle");
  });

  for (const transition of VALID_TRANSITIONS) {
    test(`${transition.from} moves to ${transition.to} on ${transition.event}`, () => {
      expect(transitionSession(transition.from, transition.event)).toBe(transition.to);
    });
  }

  for (const transition of IGNORED_TRANSITIONS) {
    test(`${transition.from} stays on ${transition.to} on ${transition.event}`, () => {
      expect(transitionSession(transition.from, transition.event)).toBe(transition.to);
    });
  }
});
