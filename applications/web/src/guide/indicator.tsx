import { useSyncExternalStore } from "react";
import type { ReactElement } from "react";

import { describeStepPosition } from "@/guide/messages";
import type { TaskStore } from "@/guide/schema";

export type TaskIndicatorProps = {
  store: TaskStore;
  language: string;
};

export function TaskIndicator({ store, language }: TaskIndicatorProps): ReactElement | null {
  const machine = useSyncExternalStore(store.subscribe, store.getMachine, store.getMachine);
  const step = machine?.current() ?? null;

  if (machine === null || step === null) {
    return null;
  }

  const position = machine.stepIndex + 1;
  const count = machine.task.steps.length;

  return (
    <p
      role="status"
      className="pointer-events-none absolute top-[calc(max(1rem,env(safe-area-inset-top))+3.5rem)] left-[max(1rem,env(safe-area-inset-left))] flex w-max max-w-[calc(100%-2rem)] items-baseline gap-3 rounded-md bg-umbra px-4 py-2 text-sm leading-5 text-corona sm:top-20 sm:left-6 sm:max-w-sm"
    >
      <span className="sr-only">{describeStepPosition(language, position, count)}</span>
      <span aria-hidden="true" className="font-mono text-gris">
        {position}/{count}
      </span>
      <span className="line-clamp-2">{step.say}</span>
    </p>
  );
}
