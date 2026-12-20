import type { LiveToolOutput } from "@ovr/contracts/live/contract";
import type {
  GeminiAudio,
  GeminiAudioCallbacks,
  GeminiAudioFactory,
} from "@ovr/gemini/live/audio/schema";
import type {
  GeminiClient,
  GeminiConnectParameters,
  GeminiServerMessage,
  GeminiSession,
} from "@ovr/gemini/live/schema";
import type {
  CameraFrames,
  CameraFramesCallbacks,
  CameraFramesFactory,
} from "@ovr/gemini/live/video/schema";

export type FakeGeminiSession = GeminiSession & {
  readonly parameters: GeminiConnectParameters;
  readonly audioChunks: string[];
  readonly videoFrames: string[];
  readonly contextsSent: string[];
  readonly toolResponses: { callId: string; name: string; output: LiveToolOutput }[];
  readonly isClosed: boolean;
  emitMessage: (message: GeminiServerMessage) => void;
  emitError: (message: string) => void;
  drop: (code: number, reason: string) => void;
};

export type FakeGeminiClient = GeminiClient & {
  readonly connections: GeminiConnectParameters[];
  readonly sessions: FakeGeminiSession[];
  readonly connectErrors: string[];
};

export type FakeGeminiAudio = GeminiAudio & {
  readonly callbacks: GeminiAudioCallbacks;
  readonly playedChunks: string[];
  clearCount: number;
  microphone: MediaStreamTrack | null;
  isClosed: boolean;
  emitChunk: (base64Pcm: string) => void;
  emitSpeakingStarted: () => void;
  emitSpeakingStopped: () => void;
};

export type FakeAudioFactory = {
  readonly factory: GeminiAudioFactory;
  readonly audios: FakeGeminiAudio[];
};

export type FakeCameraFrames = CameraFrames & {
  readonly tracks: (MediaStreamTrack | null)[];
  isClosed: boolean;
  emitFrame: (jpegBase64: string) => void;
};

export type FakeVideoFactory = {
  readonly factory: CameraFramesFactory;
  readonly frames: FakeCameraFrames[];
};

function createFakeSession(parameters: GeminiConnectParameters): FakeGeminiSession {
  const audioChunks: string[] = [];
  const videoFrames: string[] = [];
  const contextsSent: string[] = [];
  const toolResponses: { callId: string; name: string; output: LiveToolOutput }[] = [];
  let isClosed = false;

  const session: FakeGeminiSession = {
    parameters,
    audioChunks,
    videoFrames,
    contextsSent,
    toolResponses,
    get isClosed() {
      return isClosed;
    },
    emitMessage(message) {
      parameters.callbacks.onMessage(message);
    },
    emitError(message) {
      parameters.callbacks.onError(message);
    },
    drop(code, reason) {
      isClosed = true;
      parameters.callbacks.onClose(code, reason);
    },
    sendAudio(base64Pcm) {
      audioChunks.push(base64Pcm);
    },
    sendVideo(base64Jpeg) {
      videoFrames.push(base64Jpeg);
    },
    sendContext(text) {
      contextsSent.push(text);
    },
    respondToTool(callId, name, output) {
      toolResponses.push({ callId, name, output });
    },
    close() {
      if (isClosed) {
        return;
      }

      isClosed = true;
      parameters.callbacks.onClose(1000, "closed");
    },
  };

  return session;
}

export function createFakeGeminiClient(): FakeGeminiClient {
  const connections: GeminiConnectParameters[] = [];
  const sessions: FakeGeminiSession[] = [];
  const connectErrors: string[] = [];

  return {
    connections,
    sessions,
    connectErrors,
    connect(parameters) {
      connections.push(parameters);

      const message = connectErrors.shift();
      if (message !== undefined) {
        return Promise.reject(new Error(message));
      }

      const session = createFakeSession(parameters);
      sessions.push(session);

      return Promise.resolve(session);
    },
  };
}

export function createFakeAudioFactory(): FakeAudioFactory {
  const audios: FakeGeminiAudio[] = [];

  const factory: GeminiAudioFactory = (callbacks) => {
    let chunkHandler: ((base64Pcm: string) => void) | null = null;
    let isSpeaking = false;

    function startSpeaking(): void {
      if (isSpeaking) {
        return;
      }

      isSpeaking = true;
      callbacks.onSpeakingStarted();
    }

    function stopSpeaking(): void {
      if (!isSpeaking) {
        return;
      }

      isSpeaking = false;
      callbacks.onSpeakingStopped();
    }

    const audio: FakeGeminiAudio = {
      callbacks,
      playedChunks: [],
      clearCount: 0,
      microphone: null,
      isClosed: false,
      start(microphone, onChunk) {
        audio.microphone = microphone;
        chunkHandler = onChunk;
        return Promise.resolve();
      },
      play(base64Pcm) {
        audio.playedChunks.push(base64Pcm);
        startSpeaking();
      },
      clear() {
        audio.clearCount += 1;
        stopSpeaking();
      },
      close() {
        audio.isClosed = true;
        stopSpeaking();
      },
      emitChunk(base64Pcm) {
        chunkHandler?.(base64Pcm);
      },
      emitSpeakingStarted: startSpeaking,
      emitSpeakingStopped: stopSpeaking,
    };

    audios.push(audio);

    return audio;
  };

  return { factory, audios };
}

export function createFakeVideoFactory(): FakeVideoFactory {
  const frames: FakeCameraFrames[] = [];

  const factory: CameraFramesFactory = (callbacks: CameraFramesCallbacks) => {
    const frame: FakeCameraFrames = {
      tracks: [],
      isClosed: false,
      setTrack(track) {
        frame.tracks.push(track);
      },
      close() {
        frame.isClosed = true;
      },
      emitFrame(jpegBase64) {
        callbacks.onFrame(jpegBase64);
      },
    };

    frames.push(frame);

    return frame;
  };

  return { factory, frames };
}
