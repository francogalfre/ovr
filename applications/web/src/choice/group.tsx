import type { ReactElement } from "react";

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

const OPTION_CLASS_NAME =
  "flex h-full w-full cursor-pointer items-center justify-center rounded-full px-4 text-center text-sm text-gris peer-checked:bg-corona/[0.12] peer-checked:text-corona peer-focus-visible:outline peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-corona";

export function ChoiceGroup<Value extends string>(props: ChoiceGroupProps<Value>): ReactElement {
  return (
    <fieldset className="pointer-events-auto w-full min-w-0">
      <legend className="sr-only">{props.legend}</legend>
      <div className="flex h-11 w-full rounded-full border border-gris/50">
        {props.choices.map((choice) => (
          <label key={choice.value} className="flex h-full flex-1 p-[3px]">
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
