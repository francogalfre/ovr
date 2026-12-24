import type { ReactElement } from "react";

import type { ShownTask } from "@ovr/copilot/memory/schema";
import type { MemoryLanguageMessages } from "@ovr/ui/memory/schema";

export type MemoryTaskProps = {
  current: ShownTask | null;
  messages: MemoryLanguageMessages;
  onDelete: () => void;
};

export function MemoryTask({ current, messages, onDelete }: MemoryTaskProps): ReactElement {
  return (
    <section>
      <h3 className="mb-1 font-medium">{messages.task}</h3>
      {current === null ? (
        <p className="text-gris">{messages.nothing}</p>
      ) : (
        <div className="flex items-center justify-between gap-3">
          <span className="min-w-0 break-words">{current.task.title}</span>
          <span className="ml-auto shrink-0 font-mono text-gris">
            {messages.step(current.stepIndex + 1, current.task.steps.length)}
          </span>
          <button
            type="button"
            aria-label={`${messages.remove}: ${current.task.title}`}
            onClick={onDelete}
            className="shrink-0 rounded-full border border-gris/50 px-3 py-1 text-gris hover:text-corona focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-corona"
          >
            {messages.remove}
          </button>
        </div>
      )}
    </section>
  );
}
