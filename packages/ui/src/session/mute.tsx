import type { ReactElement } from "react";

import { PRIMARY_TOGGLE_CLASS_NAME, QUIET_TOGGLE_CLASS_NAME } from "@ovr/ui/session/toggle";

export type MuteButtonProps = {
  isMuted: boolean;
  label: string;
  onPress: () => void;
};

export function MuteButton({ isMuted, label, onPress }: MuteButtonProps): ReactElement {
  return (
    <button
      type="button"
      aria-label={label}
      aria-pressed={isMuted}
      onClick={onPress}
      className={isMuted ? PRIMARY_TOGGLE_CLASS_NAME : QUIET_TOGGLE_CLASS_NAME}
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
        className="size-6"
      >
        <rect x="9" y="3" width="6" height="11" rx="3" />
        <path d="M5 11a7 7 0 0 0 14 0" />
        {isMuted && <path d="M4 4l16 16" />}
      </svg>
    </button>
  );
}
