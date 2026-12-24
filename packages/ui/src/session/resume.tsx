import type { ReactElement } from "react";

import { FOCUS_CLASS_NAME, MOTION_CLASS_NAME } from "@ovr/ui/button/classes";

export type ResumeButtonProps = {
  label: string;
  onPress: () => void;
};

const RESUME_CLASS_NAME = `absolute inset-0 cursor-pointer hover:bg-umbra/10 active:bg-umbra/20 ${MOTION_CLASS_NAME} ${FOCUS_CLASS_NAME} focus-visible:-outline-offset-4`;

export function ResumeButton({ label, onPress }: ResumeButtonProps): ReactElement {
  return (
    <button type="button" aria-label={label} onClick={onPress} className={RESUME_CLASS_NAME} />
  );
}
