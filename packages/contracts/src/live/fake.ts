import type { LiveSessionConnection, LiveToolOutput } from "@ovr/contracts/live/contract";
import { createLiveEvents } from "@ovr/contracts/live/events";
import type { FakeLiveEvent, FakeLiveScript, FakeLiveSession } from "@ovr/contracts/live/schema";

export function createFakeLiveSession(script: FakeLiveScript = {}): FakeLiveSession {
  const events = createLiveEvents();
  const connects: LiveSessionConnection[] = [];
  const cameraTracks: (MediaStreamTrack | null)[] = [];
  const contexts: string[] = [];
  const resumeContexts: string[] = [];
  const toolResponses: { callId: string; output: LiveToolOutput }[] = [];
  let isClosed = false;

  function play(event: FakeLiveEvent): void {
    switch (event.type) {
      case "transcript":
        events.transcript(event.transcript);
        break;
      case "toolCall":
        events.toolCall(event.toolCall);
        break;
      case "audioStarted":
        events.audioStarted();
        break;
      case "speakingStarted":
        events.speakingStarted();
        break;
      case "speakingStopped":
        events.speakingStopped();
        break;
      case "interrupted":
        events.interrupted();
        break;
      case "usage":
        events.usage(event.usage);
        break;
      case "error":
        events.error(event.error);
        break;
    }
  }

  function connect(connection: LiveSessionConnection): Promise<void> {
    if (script.connectError !== undefined) {
      return Promise.reject(new Error(script.connectError.message));
    }

    connects.push(connection);

    for (const event of script.connectEvents ?? []) {
      play(event);
    }

    return Promise.resolve();
  }

  function setCamera(track: MediaStreamTrack | null): void {
    cameraTracks.push(track);
  }

  function respondToTool(
    callId: string,
    output: FakeLiveSession["toolResponses"][number]["output"],
  ): void {
    const response = { callId, output };

    toolResponses.push(response);

    for (const event of script.onToolResponse?.(response) ?? []) {
      play(event);
    }
  }

  function addContext(text: string): void {
    contexts.push(text);
  }

  function setResumeContext(text: string): void {
    resumeContexts.push(text);
  }

  function close(): void {
    if (isClosed) {
      return;
    }

    isClosed = true;

    events.closed();
  }

  return {
    connects,
    cameraTracks,
    contexts,
    resumeContexts,
    toolResponses,
    play,
    connect,
    setCamera,
    respondToTool,
    addContext,
    setResumeContext,
    close,
    subscribe: events.subscribe,
  };
}
