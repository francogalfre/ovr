import { useCallback, useEffect, useRef, useState } from "react";
import type { ReactElement } from "react";

import { describeMicrophoneFailure, startMicrophone } from "@/audio/microphone";
import { createBrowserCameraCapture } from "@/camera/browser-capture";
import { CameraPreview } from "@/camera/preview";
import { OVERLAY_TOOL_DEFINITION } from "@ovr/contracts/overlay/definition";
import { drawingStore } from "@/overlay/store";
import { answerOverlayToolCall, createOverlayPointLookup } from "@/overlay/tool";
import { debugLogs } from "@/debug/client";
import { DebugExport } from "@/debug/export";
import { createDebugIdentifier } from "@/debug/identifier";
import { KeyForgetButton } from "@/key/forget";
import { keyStore } from "@/key/store";
import { createLiveSession } from "@ovr/live/session/factory";
import type { LiveSession, LiveToolCall, LiveTranscript } from "@ovr/contracts/live/contract";
import type { Provider } from "@ovr/contracts/provider/schema";
import { INITIAL_SESSION_STATE, transitionSession } from "@/session/machine";
import type { SessionEvent, SessionState } from "@/session/machine";
import { selectSessionMessages } from "@/session/messages";
import { SessionControls } from "@/session/controls";
import { SOUL_INSTRUCTION } from "@ovr/live/session/soul";

export type SessionScreenProps = {
  provider: Provider;
  apiKey: string;
  language: string;
};

export function SessionScreen({ provider, apiKey, language }: SessionScreenProps): ReactElement {
  const [state, setState] = useState<SessionState>(INITIAL_SESSION_STATE);
  const [caption, setCaption] = useState("");
  const [cameraTrack, setCameraTrack] = useState<MediaStreamTrack | null>(null);
  const [isCameraEnabled, setIsCameraEnabled] = useState(true);
  const cameraTrackRef = useRef<MediaStreamTrack | null>(null);
  const isCameraEnabledRef = useRef(true);
  const liveSessionRef = useRef<LiveSession | null>(null);
  const microphoneTrackRef = useRef<MediaStreamTrack | null>(null);
  const sessionCameraTrackRef = useRef<MediaStreamTrack | null>(null);
  const unsubscribeRef = useRef<(() => void) | null>(null);
  const videoElementRef = useRef<HTMLVideoElement>(null);
  const audioElementRef = useRef<HTMLAudioElement>(null);
  const connectionAttemptRef = useRef(0);
  const isMountedRef = useRef(true);
  const messages = selectSessionMessages(language);

  function dispatch(event: SessionEvent): void {
    setState((currentState) => transitionSession(currentState, event));
  }

  const releaseSessionResources = useCallback((): void => {
    unsubscribeRef.current?.();
    unsubscribeRef.current = null;
    liveSessionRef.current?.close();
    liveSessionRef.current = null;
    sessionCameraTrackRef.current?.stop();
    sessionCameraTrackRef.current = null;
    microphoneTrackRef.current?.stop();
    microphoneTrackRef.current = null;
  }, []);

  function stopSession(captionAfterStop = ""): void {
    connectionAttemptRef.current += 1;
    releaseSessionResources();
    setCaption(captionAfterStop);
    dispatch("stop");
  }

  async function startSession(): Promise<void> {
    const attempt = connectionAttemptRef.current + 1;
    connectionAttemptRef.current = attempt;
    releaseSessionResources();
    setCaption("");
    dispatch("start");

    try {
      const microphoneTrack: MediaStreamTrack = await startMicrophone({
        mediaDevices: navigator.mediaDevices,
      });

      if (!isMountedRef.current || attempt !== connectionAttemptRef.current) {
        microphoneTrack.stop();
        return;
      }

      microphoneTrackRef.current = microphoneTrack;
      await connectLiveSession(microphoneTrack, attempt);
    } catch (error) {
      if (!isMountedRef.current || attempt !== connectionAttemptRef.current) {
        return;
      }

      const message =
        error instanceof Error && describeMicrophoneFailure(error) === "denied"
          ? messages.microphoneError
          : messages.connectionError;

      releaseSessionResources();
      setCaption(message);
      dispatch("error");
    }
  }

  async function connectLiveSession(
    microphoneTrack: MediaStreamTrack,
    attempt: number,
  ): Promise<void> {
    const sessionId = createDebugIdentifier();

    debugLogs.addSecret(apiKey);
    const providerLogger = debugLogs.logger(provider).child({ sessionId });
    const liveSession = createLiveSession({
      provider,
      apiKey,
      language,
      systemInstruction: SOUL_INSTRUCTION,
      tools: [OVERLAY_TOOL_DEFINITION],
      logger: providerLogger,
    });
    const isCurrentSession = (): boolean => liveSessionRef.current === liveSession;
    const unsubscribe = liveSession.subscribe({
      transcript(transcript: LiveTranscript) {
        if (!isCurrentSession()) {
          return;
        }

        if (transcript.source === "model") {
          setCaption(transcript.text);
        }
      },
      speakingStarted() {
        if (!isCurrentSession()) {
          return;
        }

        dispatch("speakingStarted");
      },
      speakingStopped() {
        if (!isCurrentSession()) {
          return;
        }

        dispatch("speakingStopped");
      },
      interrupted() {
        if (!isCurrentSession()) {
          return;
        }

        dispatch("interrupted");
      },
      toolCall(toolCall: LiveToolCall) {
        if (!isCurrentSession()) {
          return;
        }

        const callLogger = debugLogs
          .logger("overlay")
          .child({ sessionId, callId: toolCall.callId });

        void answerOverlayToolCall(toolCall, {
          provider,
          apiKey,
          drawingStore,
          capture: createBrowserCameraCapture(videoElementRef.current),
          findPoints: createOverlayPointLookup(fetch, callLogger),
          logger: callLogger,
        }).then((output) => liveSession.respondToTool(toolCall.callId, output));
      },
      error() {
        if (!isMountedRef.current || !isCurrentSession()) {
          return;
        }

        setCaption(messages.connectionError);
        dispatch("error");
        releaseSessionResources();
      },
      closed() {
        if (!isMountedRef.current || !isCurrentSession()) {
          return;
        }

        releaseSessionResources();
        setCaption("");
        dispatch("stop");
      },
    });
    liveSessionRef.current = liveSession;
    unsubscribeRef.current = unsubscribe;
    const sessionCameraTrack = isCameraEnabledRef.current
      ? (cameraTrackRef.current?.clone() ?? null)
      : null;
    sessionCameraTrackRef.current = sessionCameraTrack;

    await liveSession.connect({
      microphone: microphoneTrack,
      camera: sessionCameraTrack,
      audioElement: audioElementRef.current,
    });

    if (isMountedRef.current && attempt === connectionAttemptRef.current) {
      dispatch("connected");
    }
  }

  function toggleSession(): void {
    if (state === "connecting") {
      stopSession();
      return;
    }

    if (state === "listening" || state === "speaking") {
      stopSession();
      return;
    }

    if (state === "idle" || state === "error") {
      void startSession();
    }
  }

  function toggleCamera(): void {
    const nextIsCameraEnabled = !isCameraEnabledRef.current;
    isCameraEnabledRef.current = nextIsCameraEnabled;
    setIsCameraEnabled(nextIsCameraEnabled);
  }

  const updateCameraTrack = useCallback((track: MediaStreamTrack | null): void => {
    cameraTrackRef.current = track;
    setCameraTrack(track);
  }, []);

  useEffect(
    function updateLiveCameraTrack() {
      const liveSession = liveSessionRef.current;
      if (liveSession === null) {
        return;
      }

      sessionCameraTrackRef.current?.stop();
      const sessionCameraTrack = isCameraEnabled ? (cameraTrack?.clone() ?? null) : null;
      sessionCameraTrackRef.current = sessionCameraTrack;
      liveSession.setCamera(sessionCameraTrack);
    },
    [cameraTrack, isCameraEnabled],
  );

  useEffect(
    function releaseSessionOnUnmount() {
      isMountedRef.current = true;

      return () => {
        isMountedRef.current = false;
        connectionAttemptRef.current += 1;
        releaseSessionResources();
      };
    },
    [releaseSessionResources],
  );

  return (
    <main className="relative h-dvh w-full overflow-hidden bg-umbra text-corona">
      <audio ref={audioElementRef} autoPlay playsInline className="sr-only" />
      <CameraPreview
        isEnabled={isCameraEnabled}
        onTrackChange={updateCameraTrack}
        videoElementRef={videoElementRef}
        language={language}
      />

      <header className="pointer-events-none absolute inset-x-0 top-0 flex items-start justify-between p-6">
        <img src="/icon.svg" alt="Ovr" className="size-9" />
        <div className="flex items-center gap-4">
          <DebugExport logs={debugLogs} language={language} />
          <KeyForgetButton store={keyStore} provider={provider} language={language} />
        </div>
      </header>

      <SessionControls
        state={state}
        caption={caption}
        isCameraEnabled={isCameraEnabled}
        hasCamera={cameraTrack !== null}
        language={language}
        onToggleListening={toggleSession}
        onToggleCamera={toggleCamera}
      />
    </main>
  );
}
