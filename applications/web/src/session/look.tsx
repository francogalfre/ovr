import type { ReactElement } from "react";

import { PRIMARY_TOGGLE_CLASS_NAME, QUIET_TOGGLE_CLASS_NAME } from "@/session/toggle";

export type LookButtonProps = {
  isLooking: boolean;
  label: string;
  onPress: () => void;
};

export function LookButton({ isLooking, label, onPress }: LookButtonProps): ReactElement {
  return (
    <button
      type="button"
      aria-label={label}
      aria-pressed={isLooking}
      onClick={onPress}
      className={isLooking ? PRIMARY_TOGGLE_CLASS_NAME : QUIET_TOGGLE_CLASS_NAME}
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
        {!isLooking && <path d="M4 4l16 16" />}
      </svg>
    </button>
  );
}
