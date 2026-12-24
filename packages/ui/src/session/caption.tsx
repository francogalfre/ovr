import type { ReactElement } from "react";

export type SessionCaptionProps = {
  text: string;
};

export function SessionCaption({ text }: SessionCaptionProps): ReactElement {
  return (
    <p aria-live="polite" aria-atomic="true" className="flex w-full items-center justify-center">
      {text !== "" && (
        <span className="line-clamp-2 rounded-2xl bg-umbra px-5 py-3 text-center text-sm leading-5 text-corona">
          {text}
        </span>
      )}
    </p>
  );
}
