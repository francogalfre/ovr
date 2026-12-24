import { startMicrophone } from "@ovr/copilot/audio/microphone";
import type {
  MicrophoneDevices,
  MicrophoneStream,
  MicrophoneTrack,
} from "@ovr/copilot/audio/schema";
import { unlockAudioPlayback } from "@ovr/copilot/audio/unlock";

import { chooseInitialCamera } from "@/camera/choose";
import { startCameraInGesture } from "@/camera/session";
import type { CameraStream } from "@/camera/schema";
import type {
  MicrophoneStarterRequest,
  PreparedSession,
  PreparedValue,
  PrepareSessionRequest,
} from "@/session/schema";

export function prepareSession<
  Stream extends CameraStream,
  Track extends MicrophoneTrack,
  AudioStream,
>(request: PrepareSessionRequest<Stream, Track, AudioStream>): PreparedSession<Stream, Track> {
  unlockAudioPlayback({
    audio: request.audio,
    context: request.context,
    logger: request.logger,
  });

  request.startRoom?.();

  const camera =
    request.startRoom === null
      ? startCameraInGesture({
          mediaDevices: request.cameraDevices,
          choice: chooseInitialCamera(request.isTouchDevice),
        })
      : null;

  const microphone = startMicrophoneInGesture(request.microphoneDevices);

  return { camera, microphone };
}

function startMicrophoneInGesture<Track extends MicrophoneTrack>(
  mediaDevices: MicrophoneDevices<MicrophoneStream<Track>> | undefined,
): Promise<PreparedValue<Track>> {
  return startMicrophone<Track, MicrophoneStream<Track>>({ mediaDevices }).then(
    (track) => ({ isReady: true, value: track }),
    (error: Error) => ({ isReady: false, error }),
  );
}

export function readPreparedValue<Value>(prepared: Promise<PreparedValue<Value>>): Promise<Value> {
  return prepared.then((result) => {
    if (!result.isReady) {
      throw result.error;
    }

    return result.value;
  });
}

export function createMicrophoneStarter<Track extends MicrophoneTrack>(
  request: MicrophoneStarterRequest<Track>,
): () => Promise<Track> {
  const { prepared, startDefault } = request;
  let shouldUsePrepared = prepared !== null;

  return () => {
    if (prepared !== null && shouldUsePrepared) {
      shouldUsePrepared = false;

      return readPreparedValue(prepared);
    }

    return startDefault();
  };
}
