import { createFakeLiveSession } from "@ovr/contracts/live/fake";
import type { FakeLiveScript, FakeLiveSession } from "@ovr/contracts/live/schema";
import type { LiveSessionFactoryOptions } from "@ovr/live/session/factory";
import { NOOP_LOGGER } from "@ovr/observability/logger";
import type { SessionEvent } from "@ovr/copilot/session/machine";
import type {
  SessionDependencies,
  SessionFailure,
  SessionSettings,
  SessionToolRequest,
} from "@ovr/copilot/session/schema";

export const SETTINGS: SessionSettings = {
  provider: "gemini",
  apiKey: "AIzaSyFake",
  language: "es-AR",
};

export type FakeTrack = MediaStreamTrack & {
  isStopped: boolean;
  clones: FakeTrack[];
};

export function createFakeTrack(): FakeTrack {
  const clones: FakeTrack[] = [];
  const track: FakeTrack = Object.assign(Object.create(null), {
    enabled: true,
    isStopped: false,
    clones,
    stop: () => {
      track.isStopped = true;
    },
    clone: () => {
      const copy = createFakeTrack();
      clones.push(copy);

      return copy;
    },
  });

  return track;
}

export function createSessionHarness(
  script: FakeLiveScript = {},
  overrides: Partial<SessionDependencies> = {},
) {
  const microphone = createFakeTrack();
  const sessions: FakeLiveSession[] = [];
  const createdOptions: LiveSessionFactoryOptions[] = [];
  const events: SessionEvent[] = [];
  const notices: string[] = [];
  const failures: (SessionFailure | null)[] = [];
  const toolRequests: SessionToolRequest[] = [];
  let clearCount = 0;
  const dependencies: SessionDependencies = {
    documents: { soul: "SOUL", backend: "BACKEND", delegation: "DELEGATION", skills: ["SKILL"] },
    startMicrophone: async () => microphone,
    createSession: (options) => {
      const session = createFakeLiveSession(script);
      sessions.push(session);
      createdOptions.push(options);

      return session;
    },
    createSessionIdentifier: () => "session-1",
    createLogger: () => NOOP_LOGGER,
    answerTool: async (request) => {
      toolRequests.push(request);

      return { drawn: [] };
    },
    readAudioElement: () => null,
    clearDrawings: () => {
      clearCount += 1;
    },
    recordActivity: () => {},
    watchMicrophone: () => () => {},
    showMuted: () => {},
    readTaskContext: () => null,
    readMemoryContext: () => null,
    endTask: () => {},
    forgetSearchView: () => {},
    forgetShownHands: () => {},
    dispatch: (event) => events.push(event),
    showNotice: (text) => notices.push(text),
    showFailure: (failure) => failures.push(failure),
    ...overrides,
  };

  return {
    dependencies,
    microphone,
    sessions,
    createdOptions,
    events,
    notices,
    failures,
    toolRequests,
    readClearCount: () => clearCount,
  };
}
