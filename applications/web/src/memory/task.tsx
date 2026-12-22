import type { ReactElement } from "react";

import type { TaskMachine } from "@ovr/shared/guide/schema";

import type { MemoryLanguageMessages } from "@/memory/schema";

export type MemoryTaskProps = {
  machine: TaskMachine | null;
  messages: MemoryLanguageMessages;
};

export function MemoryTask({ machine, messages }: MemoryTaskProps): ReactElement {
  const isInProgress = machine !== null && !machine.done;

  return (
    <section>
      <h3 className="mb-1 font-medium">{messages.task}</h3>
      {isInProgress ? (
        <p className="flex justify-between gap-4">
          <span className="min-w-0 break-words">{machine.task.title}</span>
          <span className="shrink-0 font-mono text-gris">
            {messages.step(machine.stepIndex + 1, machine.task.steps.length)}
          </span>
        </p>
      ) : (
        <p className="text-gris">{messages.nothing}</p>
      )}
    </section>
  );
}
