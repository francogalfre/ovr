import type { ReactElement } from "react";

export type ConnectingDotsProps = {
  label: string;
};

export function ConnectingDots({ label }: ConnectingDotsProps): ReactElement {
  return (
    <p role="status" className="flex h-4 items-center gap-1.5 rounded-full bg-umbra/70 px-2">
      <span className="sr-only">{label}</span>
      <span aria-hidden="true" className="size-1.5 rounded-full bg-corona" />
      <span aria-hidden="true" className="size-1.5 rounded-full bg-corona/70" />
      <span aria-hidden="true" className="size-1.5 rounded-full bg-corona/40" />
    </p>
  );
}
