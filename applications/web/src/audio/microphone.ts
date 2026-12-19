import { MICROPHONE_PERMISSION_DENIED_ERROR_NAME } from "@/audio/limits";
import { MICROPHONE_STATUS_MESSAGES } from "@/audio/messages";
import type {
  MicrophoneFailure,
  MicrophoneStartRequest,
  MicrophoneStream,
  MicrophoneTrack,
} from "@/audio/schema";

export function buildMicrophoneConstraints(): MediaStreamConstraints {
  return {
    audio: {
      echoCancellation: true,
      noiseSuppression: true,
      autoGainControl: true,
    },
    video: false,
  };
}

export async function startMicrophone<
  Track extends MicrophoneTrack,
  Stream extends MicrophoneStream<Track>,
>(request: MicrophoneStartRequest<Stream>): Promise<Track> {
  const stream = await request.mediaDevices.getUserMedia(buildMicrophoneConstraints());
  const [track] = stream.getAudioTracks();

  if (track === undefined) {
    throw new Error(MICROPHONE_STATUS_MESSAGES.failed);
  }

  return track;
}

export function setMicrophoneMuted(track: MicrophoneTrack, isMuted: boolean): void {
  track.enabled = !isMuted;
}

export function describeMicrophoneFailure(error: Error): MicrophoneFailure {
  if (error.name === MICROPHONE_PERMISSION_DENIED_ERROR_NAME) {
    return "denied";
  }

  return "failed";
}
