import type { GeminiAudio } from "@ovr/gemini/live/audio/schema";
import type { CameraFrames } from "@ovr/gemini/live/video/schema";
import type {
  GeminiRuntime,
  GeminiRuntimeCallbacks,
  GeminiRuntimeOptions,
} from "@ovr/gemini/live/schema";

export function createGeminiRuntime(options: GeminiRuntimeOptions): GeminiRuntime {
  let audio: GeminiAudio | null = null;
  let video: CameraFrames | null = null;
  let microphone: MediaStreamTrack | null = null;
  let camera: MediaStreamTrack | null = null;

  function stop(): void {
    audio?.close();
    audio = null;

    video?.close();
    video = null;

    microphone?.stop();
    microphone = null;

    camera?.stop();
    camera = null;
  }

  async function start(
    microphoneTrack: MediaStreamTrack,
    cameraTrack: MediaStreamTrack | null,
    callbacks: GeminiRuntimeCallbacks,
  ): Promise<void> {
    microphone = microphoneTrack;
    camera = cameraTrack;

    const audioChannel = options.createAudio({
      onSpeakingStarted: callbacks.onSpeakingStarted,
      onSpeakingStopped: callbacks.onSpeakingStopped,
    });
    audio = audioChannel;

    const videoChannel = options.createVideo({
      onFrame: callbacks.onVideoFrame,
    });
    video = videoChannel;
    videoChannel.setTrack(cameraTrack);

    await audioChannel.start(microphoneTrack, callbacks.onAudioChunk);
  }

  function setCamera(track: MediaStreamTrack | null): void {
    camera = track;
    video?.setTrack(track);
  }

  function play(base64Pcm: string): void {
    audio?.play(base64Pcm);
  }

  function clear(): void {
    audio?.clear();
  }

  return { start, setCamera, play, clear, stop };
}
