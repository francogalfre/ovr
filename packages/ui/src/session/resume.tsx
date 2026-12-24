import type { ReactElement } from "react";

export type ResumeButtonProps = {
  label: string;
  onPress: () => void;
};

export function ResumeButton({ label, onPress }: ResumeButtonProps): ReactElement {
  return (
    <button
      type="button"
      aria-label={label}
      onClick={onPress}
      className="absolute inset-0 focus-visible:outline focus-visible:outline-2 focus-visible:-outline-offset-4 focus-visible:outline-corona"
    />
  );
}
