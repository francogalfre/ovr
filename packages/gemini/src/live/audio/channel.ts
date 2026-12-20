import { encodeBase64 } from "@ovr/gemini/live/audio/base64";
import { createPlaybackContext } from "@ovr/gemini/live/audio/context";
import { PCM_PROCESSOR_NAME, SILENCE_GAIN } from "@ovr/gemini/live/audio/limits";
import { createPlayer } from "@ovr/gemini/live/audio/player";
import type { GeminiAudio, GeminiAudioCallbacks, Player } from "@ovr/gemini/live/audio/schema";

async function loadPcmProcessor(audioContext: AudioContext): Promise<void> {
  const worklet = await import("@ovr/gemini/live/audio/worklet.ts?worker&url");

  await audioContext.audioWorklet.addModule(worklet.default);
}

export function createBrowserAudio(callbacks: GeminiAudioCallbacks): GeminiAudio {
  let audioContext: AudioContext | null = null;
  let inputSource: MediaStreamAudioSourceNode | null = null;
  let workletNode: AudioWorkletNode | null = null;
  let silenceGain: GainNode | null = null;
  let player: Player | null = null;
  let messageListener: ((event: MessageEvent) => void) | null = null;

  async function start(
    microphone: MediaStreamTrack,
    onChunk: (base64Pcm: string) => void,
  ): Promise<void> {
    const context = new AudioContext();
    audioContext = context;
    await loadPcmProcessor(context);

    player = createPlayer(createPlaybackContext(context), {
      onSpeakingStarted: callbacks.onSpeakingStarted,
      onSpeakingStopped: callbacks.onSpeakingStopped,
    });

    const stream = new MediaStream([microphone]);
    const source = context.createMediaStreamSource(stream);
    inputSource = source;

    const node = new AudioWorkletNode(context, PCM_PROCESSOR_NAME);
    workletNode = node;
    messageListener = (event: MessageEvent) => {
      if (event.data instanceof ArrayBuffer) {
        onChunk(encodeBase64(new Uint8Array(event.data)));
      }
    };
    node.port.addEventListener("message", messageListener);
    node.port.start();

    const silence = context.createGain();
    silence.gain.value = SILENCE_GAIN;
    silenceGain = silence;

    source.connect(node);
    node.connect(silence);
    silence.connect(context.destination);

    if (context.state === "suspended") {
      await context.resume();
    }
  }

  function play(base64Pcm: string): void {
    player?.play(base64Pcm);
  }

  function clear(): void {
    player?.clear();
  }

  function close(): void {
    player?.close();
    player = null;

    if (workletNode !== null) {
      if (messageListener !== null) {
        workletNode.port.removeEventListener("message", messageListener);
        messageListener = null;
      }
      workletNode.disconnect();
      workletNode = null;
    }

    if (inputSource !== null) {
      inputSource.disconnect();
      inputSource = null;
    }

    if (silenceGain !== null) {
      silenceGain.disconnect();
      silenceGain = null;
    }

    const context = audioContext;
    audioContext = null;

    if (context !== null) {
      void context.close();
    }
  }

  return { start, play, clear, close };
}
