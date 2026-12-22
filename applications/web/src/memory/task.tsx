import type { ReactElement } from "react";

import type { TaskMachine } from "@ovr/shared/guide/schema";

import type { MemoryLanguageMessages } from "@/memory/schema";

export type MemoryTaskProps = {
  machine: TaskMachine | null;
  messages: MemoryLanguageMessages;
  onDelete: () => void;
};

export function MemoryTask({ machine, messages, onDelete }: MemoryTaskProps): ReactElement {
  const isInProgress = machine !== null && !machine.done;

  return (
    <section>
      <h3 className="mb-1 font-medium">{messages.task}</h3>
      {isInProgress ? (
        <div className="flex items-center justify-between gap-3">
          <span className="min-w-0 break-words">{machine.task.title}</span>
          <span className="ml-auto shrink-0 font-mono text-gris">
            {messages.step(machine.stepIndex + 1, machine.task.steps.length)}
          </span>
          <button
            type="button"
            aria-label={`${messages.remove}: ${machine.task.title}`}
            onClick={onDelete}
            className="shrink-0 rounded-full border border-gris/50 px-3 py-1 text-gris hover:text-corona focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-corona"
          >
            {messages.remove}
          </button>
        </div>
      ) : (
        <p className="text-gris">{messages.nothing}</p>
      )}
    </section>
  );
}
