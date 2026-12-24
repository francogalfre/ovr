import type { ReactElement } from "react";

export type SessionHeaderProps = {
  label: string;
  onClose: () => void;
};

export function SessionHeader({ label, onClose }: SessionHeaderProps): ReactElement {
  return (
    <header className="pointer-events-none absolute inset-x-0 top-0 flex justify-end pt-[max(1rem,env(safe-area-inset-top))] pr-[max(1rem,env(safe-area-inset-right))] pl-[max(1rem,env(safe-area-inset-left))]">
      <button
        type="button"
        aria-label={label}
        onClick={onClose}
        className="pointer-events-auto flex size-11 items-center justify-center rounded-full border border-gris/50 bg-umbra text-corona hover:bg-gris/20 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-corona"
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
          <path d="M6 6l12 12M18 6L6 18" />
        </svg>
      </button>
    </header>
  );
}
