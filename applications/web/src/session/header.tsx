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
        className="group pointer-events-auto flex size-11 items-center justify-center rounded-full text-corona focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-corona"
      >
        <span className="flex size-8 items-center justify-center rounded-full bg-umbra/70 group-hover:bg-umbra">
          <svg
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.75"
            strokeLinecap="round"
            strokeLinejoin="round"
            aria-hidden="true"
            focusable="false"
            className="size-4"
          >
            <path d="M6 6l12 12M18 6L6 18" />
          </svg>
        </span>
      </button>
    </header>
  );
}
