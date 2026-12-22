import type { ReactElement } from "react";

export type SettingsButtonProps = {
  isOpen: boolean;
  label: string;
  onPress: () => void;
};

export function SettingsButton({ isOpen, label, onPress }: SettingsButtonProps): ReactElement {
  return (
    <button
      type="button"
      aria-label={label}
      aria-expanded={isOpen}
      onClick={onPress}
      className="pointer-events-auto flex size-11 items-center justify-center rounded-full border border-gris/50 bg-umbra text-corona sm:hidden focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-corona"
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
        <path d="M4 7h16M4 12h16M4 17h16" />
      </svg>
    </button>
  );
}
