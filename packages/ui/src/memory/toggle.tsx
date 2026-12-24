import type { ReactElement } from "react";

import { CHECKBOX_CLASS_NAME, MOTION_CLASS_NAME } from "@ovr/ui/button/classes";

const REMEMBER_INPUT_ID = "remember-memory";

const LABEL_CLASS_NAME = `-mx-3 flex min-h-11 cursor-pointer items-start gap-3 rounded-2xl px-3 py-2 text-sm hover:bg-corona/[0.07] active:bg-corona/12 ${MOTION_CLASS_NAME}`;

export type MemoryToggleProps = {
  label: string;
  hint: string;
  isChecked: boolean;
  onCheckedChange: (isChecked: boolean) => void;
};

export function MemoryToggle(props: MemoryToggleProps): ReactElement {
  return (
    <label htmlFor={REMEMBER_INPUT_ID} className={LABEL_CLASS_NAME}>
      <input
        id={REMEMBER_INPUT_ID}
        type="checkbox"
        role="switch"
        checked={props.isChecked}
        onChange={(event) => props.onCheckedChange(event.target.checked)}
        className={`${CHECKBOX_CLASS_NAME} mt-0.5`}
      />
      <span className="flex flex-col gap-1">
        <span>{props.label}</span>
        <span className="text-xs leading-[18px] text-gris">{props.hint}</span>
      </span>
    </label>
  );
}
