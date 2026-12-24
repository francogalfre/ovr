import type { ReactElement } from "react";

import type { MemorySnapshot } from "@ovr/copilot/memory/schema";
import type { MemoryLanguageMessages } from "@ovr/ui/memory/schema";

export type ProfileSectionProps = {
  profile: MemorySnapshot["profile"];
  messages: MemoryLanguageMessages;
};

export function ProfileSection({ profile, messages }: ProfileSectionProps): ReactElement {
  const known = (["level", "hand", "units"] as const).flatMap((field) => {
    const choice = profile[field];

    return choice === undefined ? [] : [{ field, choice }];
  });

  return (
    <section>
      <h3 className="mb-1 font-medium">{messages.profile}</h3>
      {known.length === 0 ? <p className="text-gris">{messages.nothing}</p> : null}
      <dl>
        {known.map(({ field, choice }) => (
          <div key={field} className="flex justify-between gap-4">
            <dt className="text-gris">{messages[field]}</dt>
            <dd>{messages.values[choice]}</dd>
          </div>
        ))}
      </dl>
    </section>
  );
}
