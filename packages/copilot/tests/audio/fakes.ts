import type {
  MicrophoneDevices,
  MicrophoneStream,
  MicrophoneTrack,
} from "@ovr/copilot/audio/schema";

export type FakeMicrophoneTrack = MicrophoneTrack & {
  isStopped: boolean;
};

export type FakeMicrophoneStream = MicrophoneStream<FakeMicrophoneTrack> & {
  audioTracks: FakeMicrophoneTrack[];
};

export type FakeMicrophoneDevices = MicrophoneDevices<FakeMicrophoneStream> & {
  requestedConstraints: MediaStreamConstraints[];
};

export function createFakeMicrophoneTrack(): FakeMicrophoneTrack {
  const track: FakeMicrophoneTrack = {
    enabled: true,
    isStopped: false,
    stop: () => {
      track.isStopped = true;
    },
  };

  return track;
}

export function createFakeMicrophoneStream(): FakeMicrophoneStream {
  const audioTracks = [createFakeMicrophoneTrack()];

  return { audioTracks, getAudioTracks: () => audioTracks };
}

export function createGrantingMicrophoneDevices(
  stream: FakeMicrophoneStream,
): FakeMicrophoneDevices {
  const requestedConstraints: MediaStreamConstraints[] = [];

  return {
    requestedConstraints,
    getUserMedia: (constraints: MediaStreamConstraints) => {
      requestedConstraints.push(constraints);
      return Promise.resolve(stream);
    },
  };
}

export function createRefusingMicrophoneDevices(errorName: string): FakeMicrophoneDevices {
  const refusal = new Error("Microphone refused");
  refusal.name = errorName;

  return {
    requestedConstraints: [],
    getUserMedia: () => Promise.reject(refusal),
  };
}
