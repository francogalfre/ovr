import type { ReactElement } from "react";

import { MOTION_CLASS_NAME } from "@ovr/ui/button/classes";

export type Choice<Value extends string> = {
  value: Value;
  label: string;
};

export type ChoiceGroupProps<Value extends string> = {
  legend: string;
  name: string;
  choices: readonly Choice<Value>[];
  selected: Value;
  onSelect: (value: Value) => void;
};

const OPTION_CLASS_NAME = `flex h-full w-full items-center justify-center rounded-full px-4 text-center text-sm text-gris ${MOTION_CLASS_NAME} group-hover:bg-corona/[0.06] group-hover:text-corona motion-safe:group-active:scale-[0.98] peer-checked:bg-corona/[0.12] peer-checked:text-corona peer-checked:group-hover:bg-corona/[0.18] peer-focus-visible:outline peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-corona`;

export function ChoiceGroup<Value extends string>(props: ChoiceGroupProps<Value>): ReactElement {
  return (
    <fieldset className="pointer-events-auto w-full min-w-0">
      <legend className="sr-only">{props.legend}</legend>
      <div className="flex h-12 w-full rounded-full border border-gris/50">
        {props.choices.map((choice) => (
          <label key={choice.value} className="group flex h-full flex-1 cursor-pointer p-[3px]">
            <input
              type="radio"
              name={props.name}
              value={choice.value}
              checked={choice.value === props.selected}
              onChange={() => props.onSelect(choice.value)}
              className="peer sr-only"
            />
            <span className={OPTION_CLASS_NAME}>{choice.label}</span>
          </label>
        ))}
      </div>
    </fieldset>
  );
}
