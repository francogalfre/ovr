import type { ReactElement } from "react";

import type { Provider } from "@ovr/contracts/provider/schema";

import { OfflineNotice } from "@/offline/notice";
import { SessionCaption } from "@/session/caption";
import type { SessionState } from "@/session/machine";
import { selectSessionMessages } from "@/session/messages";

export type SessionControlsProps = {
  state: SessionState;
  caption: string;
  isCameraEnabled: boolean;
  hasCamera: boolean;
  isOnline: boolean;
  language: string;
  provider: Provider;
  onToggleListening: () => void;
  onToggleCamera: () => void;
};

export function SessionControls({
  state,
  caption,
  isCameraEnabled,
  hasCamera,
  isOnline,
  language,
  provider,
  onToggleListening,
  onToggleCamera,
}: SessionControlsProps): ReactElement {
  const messages = selectSessionMessages(language);
  const isMicrophonePressed = state === "listening" || state === "speaking";
  const isConnecting = state === "connecting";
  const isStartingDisabled = !isOnline && (state === "idle" || state === "error");
  const captionText = caption === "" ? messages.state[state] : caption;
  const cameraLabel = !isCameraEnabled
    ? messages.camera.disabled
    : hasCamera
      ? messages.camera.enabled
      : messages.camera.unavailable;
  const microphoneClassName = isMicrophonePressed
    ? "flex size-20 items-center justify-center rounded-full border border-corona bg-umbra text-corona hover:bg-gris/20 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-corona disabled:cursor-not-allowed disabled:border-gris disabled:text-gris"
    : "flex size-20 items-center justify-center rounded-full bg-corona text-umbra hover:bg-corona/90 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-corona disabled:cursor-not-allowed disabled:bg-gris disabled:text-umbra";
  const cameraClassName = isCameraEnabled
    ? "flex size-12 items-center justify-center rounded-full bg-corona text-umbra hover:bg-corona/90 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-corona"
    : "flex size-12 items-center justify-center rounded-full border border-gris bg-umbra text-corona hover:bg-gris/20 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-corona";

  return (
    <section className="pointer-events-none absolute inset-0 flex flex-col justify-end p-6">
      <div className="pointer-events-auto mx-auto flex w-full max-w-xl flex-col items-center gap-4">
        <OfflineNotice isOnline={isOnline} language={language} provider={provider} />
        <SessionCaption text={captionText} />

        <div className="grid grid-cols-[3rem_5rem_3rem] items-center gap-4">
          <span aria-hidden="true" />

          <button
            type="button"
            aria-label={messages.microphone[state]}
            aria-pressed={isMicrophonePressed}
            aria-busy={isConnecting}
            disabled={isStartingDisabled}
            onClick={onToggleListening}
            className={microphoneClassName}
          >
            <svg
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.75"
              strokeLinecap="round"
              strokeLinejoin="round"
              aria-hidden="true"
              focusable="false"
              className="size-7"
            >
              <rect x="9" y="3" width="6" height="11" rx="3" />
              <path d="M5 11a7 7 0 0 0 14 0" />
              <path d="M12 18v3" />
            </svg>
          </button>

          <button
            type="button"
            aria-label={cameraLabel}
            aria-pressed={isCameraEnabled}
            onClick={onToggleCamera}
            className={cameraClassName}
          >
            <svg
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.75"
              strokeLinecap="round"
              strokeLinejoin="round"
              aria-hidden="true"
              focusable="false"
              className="size-5"
            >
              <path d="M4 8h3l1.5-2h7L17 8h3v10H4z" />
              <circle cx="12" cy="13" r="3.5" />
              {!isCameraEnabled && <path d="M4 4l16 16" />}
            </svg>
          </button>
        </div>
      </div>
    </section>
  );
}
