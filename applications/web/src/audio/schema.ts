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

export type PlayableAudio = {
  play: () => Promise<void>;
};
