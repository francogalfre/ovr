import type { ReactElement } from "react";

import { PRIMARY_CLASS_NAME } from "@ovr/ui/button/classes";

export type RetryButtonProps = {
  label: string;
  onPress: () => void;
};

export function RetryButton({ label, onPress }: RetryButtonProps): ReactElement {
  return (
    <button type="button" onClick={onPress} className={`${PRIMARY_CLASS_NAME} h-12 px-8`}>
      {label}
    </button>
  );
}
