export const INITIAL_SESSION_STATE: SessionState = "idle";

export type SessionState = "idle" | "connecting" | "listening" | "speaking" | "error";

export type SessionEvent =
  | "start"
  | "connected"
  | "speakingStarted"
  | "speakingStopped"
  | "interrupted"
  | "error"
  | "stop";

export function transitionSession(state: SessionState, event: SessionEvent): SessionState {
  switch (event) {
    case "start":
      return state === "idle" || state === "error" ? "connecting" : state;
    case "connected":
      return state === "connecting" ? "listening" : state;
    case "speakingStarted":
      return state === "listening" ? "speaking" : state;
    case "speakingStopped":
    case "interrupted":
      return state === "speaking" ? "listening" : state;
    case "error":
      return "error";
    case "stop":
      return "idle";
  }
}

export function isSessionActiveIn(state: SessionState): boolean {
  return state !== "idle" && state !== "error";
}
