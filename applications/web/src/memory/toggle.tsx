import type { ReactElement } from "react";

const REMEMBER_INPUT_ID = "remember-memory";

export type MemoryToggleProps = {
  label: string;
  hint: string;
  isChecked: boolean;
  onCheckedChange: (isChecked: boolean) => void;
};

export function MemoryToggle(props: MemoryToggleProps): ReactElement {
  return (
    <label htmlFor={REMEMBER_INPUT_ID} className="flex min-h-11 items-start gap-3 py-2 text-sm">
      <input
        id={REMEMBER_INPUT_ID}
        type="checkbox"
        role="switch"
        checked={props.isChecked}
        onChange={(event) => props.onCheckedChange(event.target.checked)}
        className="mt-0.5 size-4 shrink-0 accent-corona focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-corona"
      />
      <span className="flex flex-col gap-1">
        <span>{props.label}</span>
        <span className="text-gris">{props.hint}</span>
      </span>
    </label>
  );
}
