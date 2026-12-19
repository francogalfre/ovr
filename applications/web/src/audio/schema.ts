export type MicrophoneTrack = {
  enabled: boolean;
  stop: () => void;
};

export type MicrophoneStream = {
  getAudioTracks: () => MicrophoneTrack[];
};

export type MicrophoneDevices<Stream extends MicrophoneStream> = {
  getUserMedia: (constraints: MediaStreamConstraints) => Promise<Stream>;
};

export type MicrophoneStartRequest<Stream extends MicrophoneStream> = {
  mediaDevices: MicrophoneDevices<Stream>;
};

export type MicrophoneStatus = "starting" | "live" | "denied" | "failed";

export type MicrophoneFailure = "denied" | "failed";
