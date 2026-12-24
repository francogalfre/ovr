import type { ReactElement } from "react";

export type RetryButtonProps = {
  label: string;
  onPress: () => void;
};

export function RetryButton({ label, onPress }: RetryButtonProps): ReactElement {
  return (
    <button
      type="button"
      onClick={onPress}
      className="h-12 rounded-full bg-corona px-8 text-sm font-medium text-umbra hover:bg-corona/90 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-corona"
    >
      {label}
    </button>
  );
}
