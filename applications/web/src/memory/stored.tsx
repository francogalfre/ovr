import type { ReactElement } from "react";

import type { MemoryFact } from "@ovr/contracts/memory/schema";
import type { TaskMachine } from "@ovr/shared/guide/schema";

import type { MemoryLanguageMessages, MemorySnapshot } from "@/memory/schema";
import { MemoryTask } from "@/memory/task";

export type StoredMemoryProps = {
  snapshot: MemorySnapshot;
  machine: TaskMachine | null;
  messages: MemoryLanguageMessages;
  onDeleteFact: (fact: MemoryFact) => void;
  onDeleteTask: () => void;
};

export function StoredMemory(props: StoredMemoryProps): ReactElement {
  const { snapshot, machine, messages } = props;
  const profile = (["level", "hand", "units"] as const).flatMap((field) => {
    const choice = snapshot.profile[field];

    return choice === undefined ? [] : [{ field, choice }];
  });

  return (
    <div className="flex flex-col gap-5 text-sm">
      <section>
        <h3 className="mb-1 font-medium">{messages.profile}</h3>
        {profile.length === 0 ? <p className="text-gris">{messages.nothing}</p> : null}
        <dl>
          {profile.map(({ field, choice }) => (
            <div key={field} className="flex justify-between gap-4">
              <dt className="text-gris">{messages[field]}</dt>
              <dd>{messages.values[choice]}</dd>
            </div>
          ))}
        </dl>
      </section>

      <section>
        <h3 className="mb-1 font-medium">{messages.facts}</h3>
        {snapshot.facts.length === 0 ? <p className="text-gris">{messages.nothing}</p> : null}
        <ul className="flex flex-col gap-2">
          {snapshot.facts.map((fact) => (
            <li key={fact} className="flex items-center justify-between gap-3">
              <span className="min-w-0 break-words">{fact}</span>
              <button
                type="button"
                aria-label={`${messages.remove}: ${fact}`}
                onClick={() => props.onDeleteFact(fact)}
                className="shrink-0 rounded-full border border-gris/50 px-3 py-1 text-gris hover:text-corona focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-corona"
              >
                {messages.remove}
              </button>
            </li>
          ))}
        </ul>
      </section>

      <MemoryTask machine={machine} messages={messages} onDelete={props.onDeleteTask} />
    </div>
  );
}
