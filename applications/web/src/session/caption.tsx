import type { ReactElement } from "react";

export type SessionCaptionProps = {
  text: string;
};

export function SessionCaption({ text }: SessionCaptionProps): ReactElement {
  return (
    <p
      aria-live="polite"
      aria-atomic="true"
      className="flex min-h-12 w-full items-center justify-center"
    >
      {text !== "" && (
        <span className="line-clamp-2 rounded-md bg-umbra/70 px-4 py-1.5 text-center text-sm leading-5 text-corona">
          {text}
        </span>
      )}
    </p>
  );
}
