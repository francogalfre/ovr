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
  variant: "compact" | "wide";
  onSelect: (value: Value) => void;
};

const OPTION_CLASS_NAME =
  "block cursor-pointer rounded-full text-center text-sm text-gris hover:text-corona peer-checked:bg-corona/15 peer-checked:text-corona peer-focus-visible:outline peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-corona";

const OPTION_SPACING = { compact: "px-3 py-1", wide: "px-4 py-2" };

export function ChoiceGroup<Value extends string>(props: ChoiceGroupProps<Value>): ReactElement {
  const isWide = props.variant === "wide";

  return (
    <fieldset className="pointer-events-auto min-w-0">
      <legend className={isWide ? "mb-2 text-sm" : "sr-only"}>{props.legend}</legend>
      <div className="flex gap-1 rounded-full border border-gris/50 bg-umbra p-1">
        {props.choices.map((choice) => (
          <label key={choice.value} className="flex-1">
            <input
              type="radio"
              name={props.name}
              value={choice.value}
              checked={choice.value === props.selected}
              onChange={() => props.onSelect(choice.value)}
              className="peer sr-only"
            />
            <span className={`${OPTION_CLASS_NAME} ${OPTION_SPACING[props.variant]}`}>
              {choice.label}
            </span>
          </label>
        ))}
      </div>
    </fieldset>
  );
}
