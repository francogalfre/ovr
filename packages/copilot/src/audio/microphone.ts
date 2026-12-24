import {
  INSECURE_CONTEXT_ERROR_NAME,
  MICROPHONE_MISSING_ERROR_NAME,
  MICROPHONE_PERMISSION_DENIED_ERROR_NAME,
} from "@ovr/copilot/audio/limits";
import { MICROPHONE_STATUS_MESSAGES } from "@ovr/copilot/audio/messages";
import type {
  MicrophoneFailure,
  MicrophoneStartRequest,
  MicrophoneStream,
  MicrophoneTrack,
} from "@ovr/copilot/audio/schema";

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
  if (request.mediaDevices === undefined) {
    throw createInsecureContextError();
  }

  const stream = await request.mediaDevices.getUserMedia(buildMicrophoneConstraints());
  const [track] = stream.getAudioTracks();

  if (track === undefined) {
    throw new Error(MICROPHONE_STATUS_MESSAGES.failed);
  }

  return track;
}

function createInsecureContextError(): Error {
  const error = new Error(MICROPHONE_STATUS_MESSAGES.failed);
  error.name = INSECURE_CONTEXT_ERROR_NAME;

  return error;
}

export function setMicrophoneMuted(track: MicrophoneTrack, isMuted: boolean): void {
  track.enabled = !isMuted;
}

export function describeMicrophoneFailure(error: Error): MicrophoneFailure {
  if (error.name === MICROPHONE_PERMISSION_DENIED_ERROR_NAME) {
    return "denied";
  }

  if (error.name === MICROPHONE_MISSING_ERROR_NAME) {
    return "missing";
  }

  if (error.name === INSECURE_CONTEXT_ERROR_NAME) {
    return "insecure";
  }

  return "failed";
}
