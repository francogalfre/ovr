import type { ReactElement } from "react";

import type { ShownTask } from "@ovr/copilot/memory/schema";
import { OUTLINE_CLASS_NAME } from "@ovr/ui/button/classes";
import type { MemoryLanguageMessages } from "@ovr/ui/memory/schema";

export type MemoryTaskProps = {
  current: ShownTask | null;
  messages: MemoryLanguageMessages;
  onDelete: () => void;
};

export function MemoryTask({ current, messages, onDelete }: MemoryTaskProps): ReactElement {
  return (
    <section>
      <h3 className="mb-2 font-medium">{messages.task}</h3>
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
            className={`${OUTLINE_CLASS_NAME} shrink-0 text-gris hover:text-corona`}
          >
            {messages.remove}
          </button>
        </div>
      )}
    </section>
  );
}
