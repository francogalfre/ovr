export type Resampler = {
  process: (samples: Float32Array) => Float32Array;
};

export type PlaybackSource = {
  readonly durationInSeconds: number;
  setEndedHandler: (handler: (() => void) | null) => void;
  start: (whenInSeconds: number) => void;
  stop: () => void;
  disconnect: () => void;
};

export type PlaybackContext = {
  readonly currentTime: number;
  createSource: (samples: Float32Array, sampleRate: number) => PlaybackSource;
};

export type PlayerCallbacks = {
  onSpeakingStarted: () => void;
  onSpeakingStopped: () => void;
};

export type Player = {
  play: (base64Pcm: string) => void;
  clear: () => void;
  close: () => void;
};

export type GeminiAudioCallbacks = {
  onSpeakingStarted: () => void;
  onSpeakingStopped: () => void;
};

export type GeminiAudio = {
  start: (microphone: MediaStreamTrack, onChunk: (base64Pcm: string) => void) => Promise<void>;
  play: (base64Pcm: string) => void;
  clear: () => void;
  close: () => void;
};

export type GeminiAudioFactory = (callbacks: GeminiAudioCallbacks) => GeminiAudio;
