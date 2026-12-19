import type {
  LiveSession,
  LiveSessionConnection,
  LiveSessionError,
  LiveToolOutput,
} from "@/live/contract";
import { createLiveEvents } from "@/live/events";
import { createBrowserAudio } from "@/live/gemini/audio/channel";
import { createGeminiClient } from "@/live/gemini/client";
import { dispatchGeminiEvent, readGeminiEvents } from "@/live/gemini/events";
import { GEMINI_CONNECTION_ERROR_MESSAGE, GEMINI_LIVE_MODEL } from "@/live/gemini/limits";
import { createGeminiRuntime } from "@/live/gemini/runtime";
import type {
  GeminiEventSink,
  GeminiRuntime,
  GeminiServerMessage,
  GeminiSession,
  GeminiSessionOptions,
} from "@/live/gemini/schema";
import { SOUL_INSTRUCTION } from "@/live/gemini/soul";
import { createBrowserCameraFrames } from "@/live/gemini/video/browser";

function describeFailure(error: Error): string {
  return error.message.length > 0 ? error.message : GEMINI_CONNECTION_ERROR_MESSAGE;
}

export function createGeminiLiveSession(options: GeminiSessionOptions): LiveSession {
  const events = createLiveEvents();
  const createClient = options.createClient ?? createGeminiClient;
  const createAudio = options.createAudio ?? createBrowserAudio;
  const createVideo = options.createVideo ?? createBrowserCameraFrames;
  const client = createClient(options.apiKey);
  const model = options.model ?? GEMINI_LIVE_MODEL;
  const contexts: string[] = [];
  const pendingToolNames = new Map<string, string>();
  let runtime: GeminiRuntime | null = null;
  let currentSession: GeminiSession | null = null;
  let connectionSequence = 0;
  let lastErrorMessage: string | null = null;
  let reconnectUsed = false;
  let isConnecting = false;
  let isClosedByUser = false;
  let isShutdown = false;
  let hasEmittedClosed = false;

  function stopRuntime(): void {
    runtime?.stop();
    runtime = null;
    pendingToolNames.clear();
  }

  function finishClosed(): void {
    if (hasEmittedClosed) {
      return;
    }

    hasEmittedClosed = true;
    isShutdown = true;
    currentSession = null;
    stopRuntime();
    events.closed();
  }

  function finishWithError(message: string): void {
    if (hasEmittedClosed) {
      return;
    }

    const error: LiveSessionError = { message };

    isShutdown = true;
    stopRuntime();
    events.error(error);
    finishClosed();
  }

  const eventSink: GeminiEventSink = {
    audio(data) {
      runtime?.play(data);
    },
    transcript(transcript) {
      events.transcript(transcript);
    },
    toolCall(toolCall) {
      pendingToolNames.set(toolCall.callId, toolCall.name);
      events.toolCall(toolCall);
    },
    toolCallCancellation(callIds) {
      for (const callId of callIds) {
        pendingToolNames.delete(callId);
      }
    },
    interrupted() {
      runtime?.clear();
      events.interrupted();
    },
    usage(usage) {
      events.usage(usage);
    },
  };

  function handleMessage(message: GeminiServerMessage): void {
    for (const event of readGeminiEvents(message)) {
      dispatchGeminiEvent(event, eventSink);
    }
  }

  function handleClose(code: number, reason: string): void {
    if (isShutdown) {
      return;
    }

    currentSession = null;

    if (isClosedByUser) {
      finishClosed();
      return;
    }

    if (reconnectUsed) {
      const detail = reason.length > 0 ? `: ${reason}` : "";
      finishWithError(lastErrorMessage ?? `Gemini live connection dropped (${code})${detail}`);
      return;
    }

    reconnectUsed = true;
    void reconnect();
  }

  async function reconnect(): Promise<void> {
    lastErrorMessage = null;

    try {
      await openConnection();
    } catch (error) {
      if (isClosedByUser || isShutdown) {
        return;
      }

      const message =
        error instanceof Error ? describeFailure(error) : GEMINI_CONNECTION_ERROR_MESSAGE;

      finishWithError(message);
    }
  }

  async function openConnection(): Promise<void> {
    connectionSequence += 1;
    const sequence = connectionSequence;
    lastErrorMessage = null;

    const socket = await client.connect({
      model,
      systemInstruction: SOUL_INSTRUCTION,
      tools: options.tools,
      callbacks: {
        onMessage(message) {
          if (sequence === connectionSequence && !isShutdown) {
            handleMessage(message);
          }
        },
        onError(message) {
          if (sequence === connectionSequence) {
            lastErrorMessage = message;
          }
        },
        onClose(code, reason) {
          if (sequence === connectionSequence) {
            handleClose(code, reason);
          }
        },
      },
    });

    if (sequence !== connectionSequence || isClosedByUser || isShutdown) {
      socket.close();
      return;
    }

    currentSession = socket;
    pendingToolNames.clear();

    for (const context of contexts) {
      socket.sendContext(context);
    }
  }

  async function connect(connection: LiveSessionConnection): Promise<void> {
    if (isConnecting || currentSession !== null || isShutdown) {
      throw new Error("Gemini live session cannot connect in its current state");
    }

    isConnecting = true;
    reconnectUsed = false;
    lastErrorMessage = null;

    const sessionRuntime = createGeminiRuntime({ createAudio, createVideo });
    runtime = sessionRuntime;

    try {
      await sessionRuntime.start(connection.microphone, connection.camera, {
        onAudioChunk(base64Pcm) {
          currentSession?.sendAudio(base64Pcm);
        },
        onVideoFrame(jpegBase64) {
          currentSession?.sendVideo(jpegBase64);
        },
        onSpeakingStarted() {
          if (!isShutdown && !isClosedByUser) {
            events.speakingStarted();
          }
        },
        onSpeakingStopped() {
          if (!isShutdown && !isClosedByUser) {
            events.speakingStopped();
          }
        },
      });
      await openConnection();
      isConnecting = false;
    } catch (error) {
      isConnecting = false;

      if (!isClosedByUser && !isShutdown) {
        const message =
          error instanceof Error ? describeFailure(error) : GEMINI_CONNECTION_ERROR_MESSAGE;

        finishWithError(message);
      }

      throw error;
    }
  }

  function setCamera(track: MediaStreamTrack | null): void {
    if (isClosedByUser || isShutdown) {
      return;
    }

    runtime?.setCamera(track);
  }

  function respondToTool(callId: string, output: LiveToolOutput): void {
    if (isClosedByUser || isShutdown) {
      return;
    }

    const name = pendingToolNames.get(callId);
    if (name === undefined) {
      return;
    }

    pendingToolNames.delete(callId);
    currentSession?.respondToTool(callId, name, output);
  }

  function addContext(text: string): void {
    if (isClosedByUser || isShutdown) {
      return;
    }

    contexts.push(text);
    currentSession?.sendContext(text);
  }

  function close(): void {
    if (isClosedByUser || isShutdown) {
      return;
    }

    isClosedByUser = true;
    stopRuntime();

    const socket = currentSession;
    currentSession = null;

    if (socket === null) {
      finishClosed();
      return;
    }

    socket.close();
  }

  return {
    connect,
    setCamera,
    respondToTool,
    addContext,
    close,
    subscribe: events.subscribe,
  };
}
