import type { ReactElement } from "react";

import { QUIET_TOGGLE_CLASS_NAME } from "@ovr/ui/session/toggle";

export type FlipButtonProps = {
  isBusy: boolean;
  label: string;
  onPress: () => void;
};

export function FlipButton({ isBusy, label, onPress }: FlipButtonProps): ReactElement {
  return (
    <button
      type="button"
      aria-label={label}
      disabled={isBusy}
      onClick={onPress}
      className={QUIET_TOGGLE_CLASS_NAME}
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
        <path d="M20 11a8 8 0 0 0-14-4L4 9" />
        <path d="M4 4v5h5" />
        <path d="M4 13a8 8 0 0 0 14 4l2-2" />
        <path d="M20 20v-5h-5" />
      </svg>
    </button>
  );
}
