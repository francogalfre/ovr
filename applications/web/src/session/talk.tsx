import type { ReactElement } from "react";

import type { SessionState } from "@/session/machine";

export type TalkButtonProps = {
  state: SessionState;
  label: string;
  onPress: () => void;
};

const PRESSED_CLASS_NAME =
  "flex size-20 items-center justify-center rounded-full border border-corona bg-umbra text-corona hover:bg-gris/20 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-corona";

const RESTING_CLASS_NAME =
  "flex size-20 items-center justify-center rounded-full bg-corona text-umbra hover:bg-corona/90 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-corona";

export function TalkButton({ state, label, onPress }: TalkButtonProps): ReactElement {
  const isPressed = state === "listening" || state === "speaking";
  const isSessionActive = state !== "idle" && state !== "error";

  return (
    <button
      type="button"
      aria-label={label}
      aria-pressed={isPressed}
      aria-busy={state === "connecting"}
      onClick={onPress}
      className={isPressed ? PRESSED_CLASS_NAME : RESTING_CLASS_NAME}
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
        {isSessionActive ? (
          <rect x="7" y="7" width="10" height="10" rx="2" fill="currentColor" />
        ) : (
          <>
            <rect x="9" y="3" width="6" height="11" rx="3" />
            <path d="M5 11a7 7 0 0 0 14 0" />
            <path d="M12 18v3" />
          </>
        )}
      </svg>
    </button>
  );
}
