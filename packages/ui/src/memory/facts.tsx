import type { ReactElement } from "react";

import type { MemoryFact } from "@ovr/contracts/memory/schema";
import type { MemoryLanguageMessages } from "@ovr/ui/memory/schema";

export type FactSectionProps = {
  facts: readonly MemoryFact[];
  messages: MemoryLanguageMessages;
  onDelete: (fact: MemoryFact) => void;
};

export function FactSection({ facts, messages, onDelete }: FactSectionProps): ReactElement {
  return (
    <section>
      <h3 className="mb-1 font-medium">{messages.facts}</h3>
      {facts.length === 0 ? <p className="text-gris">{messages.nothing}</p> : null}
      <ul className="flex flex-col gap-2">
        {facts.map((fact) => (
          <li key={fact} className="flex items-center justify-between gap-3">
            <span className="min-w-0 break-words">{fact}</span>
            <button
              type="button"
              aria-label={`${messages.remove}: ${fact}`}
              onClick={() => onDelete(fact)}
              className="shrink-0 rounded-full border border-gris/50 px-3 py-1 text-gris hover:text-corona focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-corona"
            >
              {messages.remove}
            </button>
          </li>
        ))}
      </ul>
    </section>
  );
}
