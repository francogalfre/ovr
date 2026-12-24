import type { ReactElement } from "react";

import { CHECKBOX_CLASS_NAME, MOTION_CLASS_NAME } from "@ovr/ui/button/classes";

const REMEMBER_KEY_INPUT_ID = "remember-key";

const LABEL_CLASS_NAME = `mx-auto flex min-h-11 w-fit cursor-pointer items-center gap-2 px-3 text-xs text-gris hover:text-corona pointer-fine:min-h-8 ${MOTION_CLASS_NAME}`;

export type KeyRememberProps = {
  label: string;
  isChecked: boolean;
  onCheckedChange: (isChecked: boolean) => void;
};

export function KeyRemember(props: KeyRememberProps): ReactElement {
  return (
    <label htmlFor={REMEMBER_KEY_INPUT_ID} className={LABEL_CLASS_NAME}>
      <input
        id={REMEMBER_KEY_INPUT_ID}
        name="shouldRemember"
        type="checkbox"
        checked={props.isChecked}
        onChange={(event) => props.onCheckedChange(event.target.checked)}
        className={CHECKBOX_CLASS_NAME}
      />
      <span>{props.label}</span>
    </label>
  );
}
