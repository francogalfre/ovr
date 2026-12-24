import type {
  LiveSession,
  LiveSessionConnection,
  LiveSessionError,
  LiveSessionListener,
  LiveToolCall,
  LiveToolOutput,
  LiveTranscript,
  LiveUsage,
} from "@ovr/contracts/live/contract";

export type LiveEvents = {
  subscribe: (listener: LiveSessionListener) => () => void;
  transcript: (transcript: LiveTranscript) => void;
  toolCall: (toolCall: LiveToolCall) => void;
  speakingStarted: () => void;
  audioStarted: () => void;
  speakingStopped: () => void;
  interrupted: () => void;
  usage: (usage: LiveUsage) => void;
  closed: () => void;
  error: (error: LiveSessionError) => void;
};

export type FakeLiveEvent =
  | { type: "transcript"; transcript: LiveTranscript }
  | { type: "toolCall"; toolCall: LiveToolCall }
  | { type: "speakingStarted" }
  | { type: "audioStarted" }
  | { type: "speakingStopped" }
  | { type: "interrupted" }
  | { type: "usage"; usage: LiveUsage }
  | { type: "error"; error: LiveSessionError };

export type FakeToolResponse = {
  callId: string;
  output: LiveToolOutput;
};

export type FakeLiveScript = {
  connectEvents?: readonly FakeLiveEvent[];
  connectError?: LiveSessionError;
  onToolResponse?: (response: FakeToolResponse) => readonly FakeLiveEvent[];
};

export type FakeLiveSession = LiveSession & {
  connects: LiveSessionConnection[];
  cameraTracks: (MediaStreamTrack | null)[];
  contexts: string[];
  resumeContexts: string[];
  toolResponses: FakeToolResponse[];
  play: (event: FakeLiveEvent) => void;
};

export type RetryOptions = {
  signal: AbortSignal;
  wait?: ((milliseconds: number) => Promise<void>) | undefined;
};
