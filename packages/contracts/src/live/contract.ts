export type JsonValue = string | number | boolean | null | JsonValue[] | JsonObject;

export type JsonObject = { [key: string]: JsonValue };

export type LiveTranscript = {
  source: "user" | "model";
  text: string;
};

export type LiveToolCall = {
  callId: string;
  name: string;
  arguments: JsonObject;
};

export type LiveToolDefinition = {
  name: string;
  description: string;
  parameters: JsonObject;
};

export type LiveToolOutput = JsonObject;

export type LiveUsage = {
  inputTokens: number;
  outputTokens: number;
  totalTokens: number;
  activeSeconds: number | null;
};

export type LiveSessionError = {
  message: string;
};

export type LiveSessionListener = {
  transcript?: (transcript: LiveTranscript) => void;
  toolCall?: (toolCall: LiveToolCall) => void;
  speakingStarted?: () => void;
  audioStarted?: () => void;
  speakingStopped?: () => void;
  interrupted?: () => void;
  usage?: (usage: LiveUsage) => void;
  closed?: () => void;
  error?: (error: LiveSessionError) => void;
};

export type LiveSessionConnection = {
  microphone: MediaStreamTrack;
  camera: MediaStreamTrack | null;
  audioElement?: HTMLAudioElement | null;
};

export type LiveSession = {
  connect: (connection: LiveSessionConnection) => Promise<void>;
  setCamera: (track: MediaStreamTrack | null) => void;
  respondToTool: (callId: string, output: LiveToolOutput) => void;
  addContext: (text: string) => void;
  setResumeContext: (text: string) => void;
  close: () => void;
  subscribe: (listener: LiveSessionListener) => () => void;
};
