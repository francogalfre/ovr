import type { MicrophoneStatus } from "@ovr/copilot/audio/schema";

export const MICROPHONE_STATUS_MESSAGES = {
  starting: "Allow the microphone to start.",
  live: "",
  denied: "Ovr needs the microphone to hear you. Allow it in the browser settings.",
  failed: "The microphone did not start. Check that no other app is using it.",
  missing: "No microphone was found. Connect one and try again.",
  insecure: "The microphone only works over https.",
} as const satisfies Record<MicrophoneStatus, string>;
