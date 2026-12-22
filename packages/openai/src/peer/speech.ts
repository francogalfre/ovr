import { OPENAI_SPEECH_LEVEL_THRESHOLD, OPENAI_SPEECH_SILENT_POLL_COUNT } from "@ovr/openai/limits";
import type { AudioLevelMeter, SpeechMonitor, SpeechMonitorRequest } from "@ovr/openai/peer/schema";

export function createSpeechMonitor(request: SpeechMonitorRequest): SpeechMonitor {
  let meter: AudioLevelMeter | null = null;
  let intervalId: ReturnType<typeof setInterval> | null = null;
  let silentPollCount = 0;
  let isSpeaking = false;
  let hasUserTalkedOver = false;

  function finishSpeaking(): void {
    if (!isSpeaking) {
      return;
    }

    isSpeaking = false;
    request.events.speakingStopped();
  }

  function finishAfterSilence(): void {
    if (isSpeaking && hasUserTalkedOver) {
      request.events.interrupted();
    }

    finishSpeaking();
  }

  function observe(level: number): void {
    if (level < OPENAI_SPEECH_LEVEL_THRESHOLD) {
      silentPollCount += 1;

      if (silentPollCount >= OPENAI_SPEECH_SILENT_POLL_COUNT) {
        finishAfterSilence();
      }

      return;
    }

    silentPollCount = 0;

    if (!isSpeaking) {
      isSpeaking = true;
      hasUserTalkedOver = false;
      request.events.audioStarted();
      request.events.speakingStarted();
    }
  }

  function stop(): void {
    if (intervalId !== null) {
      globalThis.clearInterval(intervalId);
      intervalId = null;
    }

    meter?.close();
    meter = null;
    finishSpeaking();
  }

  return {
    listen(stream) {
      stop();
      const nextMeter = request.createMeter(stream);
      meter = nextMeter;
      intervalId = globalThis.setInterval(
        () => observe(nextMeter.readLevel()),
        request.pollIntervalInMilliseconds,
      );
    },
    hear(source) {
      hasUserTalkedOver = isSpeaking && source === "user";
    },
    stop,
  };
}
