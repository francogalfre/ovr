import type { ReactElement } from "react";

export function ExternalArrow(): ReactElement {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.75"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      focusable="false"
      className="size-3 shrink-0"
    >
      <path d="M7 17L17 7M9 7h8v8" />
    </svg>
  );
}
