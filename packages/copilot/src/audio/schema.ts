import type { Logger } from "@ovr/observability/schema";

export type MicrophoneTrack = {
  enabled: boolean;
  stop: () => void;
};

export type MicrophoneStream<Track extends MicrophoneTrack = MicrophoneTrack> = {
  getAudioTracks: () => Track[];
};

export type MicrophoneDevices<Stream extends MicrophoneStream = MicrophoneStream> = {
  getUserMedia: (constraints: MediaStreamConstraints) => Promise<Stream>;
};

export type MicrophoneStartRequest<Stream extends MicrophoneStream = MicrophoneStream> = {
  mediaDevices: MicrophoneDevices<Stream> | undefined;
};

export type MicrophoneFailure = "denied" | "failed" | "missing" | "insecure";
export type MicrophoneStatus = "starting" | "live" | MicrophoneFailure;

export type UnlockableAudio<Stream> = {
  srcObject: Stream | null;
  play: () => Promise<void>;
};

export type UnlockingContext<Stream> = {
  resume: () => Promise<void>;
  createMediaStreamDestination: () => { stream: Stream };
};

export type AudioUnlockRequest<Stream> = {
  audio: UnlockableAudio<Stream> | null;
  context: UnlockingContext<Stream>;
  logger: Logger;
};

export type LevelMeter = {
  readLevel: () => number;
  close: () => void;
};

export type VoiceWatchRequest = {
  meter: LevelMeter;
  schedule: (poll: () => void, intervalInMilliseconds: number) => () => void;
  onSpeech: () => void;
};
