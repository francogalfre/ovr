import type { ReactElement } from "react";

export type LiveIndicatorProps = {
  label: string;
  isSpeaking: boolean;
  isVideoPaused: boolean;
};

export function LiveIndicator(props: LiveIndicatorProps): ReactElement {
  const color = props.isVideoPaused ? "bg-corona/40" : "bg-corona";
  const motion = props.isSpeaking ? " voice" : "";

  return (
    <span
      role="img"
      aria-label={props.label}
      className="flex size-4 items-center justify-center rounded-full bg-umbra/70"
    >
      <span className={`size-1.5 rounded-full ${color}${motion}`} />
    </span>
  );
}
