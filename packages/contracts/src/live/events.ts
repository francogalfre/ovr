import type { LiveSessionListener } from "@ovr/contracts/live/contract";
import type { LiveEvents } from "@ovr/contracts/live/schema";

export function createLiveEvents(): LiveEvents {
  const listeners = new Set<LiveSessionListener>();

  function notify(notifyListener: (listener: LiveSessionListener) => void): void {
    for (const listener of listeners) {
      notifyListener(listener);
    }
  }

  return {
    subscribe(listener) {
      listeners.add(listener);

      return () => {
        listeners.delete(listener);
      };
    },
    transcript(transcript) {
      notify((listener) => {
        listener.transcript?.(transcript);
      });
    },
    toolCall(toolCall) {
      notify((listener) => {
        listener.toolCall?.(toolCall);
      });
    },
    audioStarted() {
      notify((listener) => {
        listener.audioStarted?.();
      });
    },
    speakingStarted() {
      notify((listener) => {
        listener.speakingStarted?.();
      });
    },
    speakingStopped() {
      notify((listener) => {
        listener.speakingStopped?.();
      });
    },
    interrupted() {
      notify((listener) => {
        listener.interrupted?.();
      });
    },
    usage(usage) {
      notify((listener) => {
        listener.usage?.(usage);
      });
    },
    closed() {
      notify((listener) => {
        listener.closed?.();
      });
    },
    error(error) {
      notify((listener) => {
        listener.error?.(error);
      });
    },
  };
}
