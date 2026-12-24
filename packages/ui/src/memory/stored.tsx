import type { ReactElement } from "react";

import type { MemoryFact } from "@ovr/contracts/memory/schema";
import type { TaskMachine } from "@ovr/shared/guide/schema";
import type { MemorySnapshot } from "@ovr/copilot/memory/schema";
import type { MemoryLanguageMessages } from "@ovr/ui/memory/schema";
import { MemoryTask } from "@ovr/ui/memory/task";
import { FactSection } from "@ovr/ui/memory/facts";
import { ProfileSection } from "@ovr/ui/memory/profile";

export type StoredMemoryProps = {
  snapshot: MemorySnapshot;
  machine: TaskMachine | null;
  messages: MemoryLanguageMessages;
  onDeleteFact: (fact: MemoryFact) => void;
  onDeleteTask: () => void;
};

export function StoredMemory(props: StoredMemoryProps): ReactElement | null {
  const { snapshot, machine, messages } = props;
  const liveTask = machine?.done === false ? machine : null;
  const shownTask = machine === null ? snapshot.parkedTask : liveTask;
  const hasProfile = Object.values(snapshot.profile).some((choice) => choice !== undefined);
  const canMemoryBeUnseen = snapshot.isSavedMemoryUnread || snapshot.hasEraseFailed;

  if (!hasProfile && snapshot.facts.length === 0 && shownTask === null) {
    return canMemoryBeUnseen ? null : (
      <p className="border-t border-gris/25 pt-6 text-xs text-gris">{messages.nothing}</p>
    );
  }

  return (
    <div className="flex flex-col gap-6 border-t border-gris/25 pt-6 text-sm">
      <ProfileSection profile={snapshot.profile} messages={messages} />
      <FactSection facts={snapshot.facts} messages={messages} onDelete={props.onDeleteFact} />
      <MemoryTask current={shownTask} messages={messages} onDelete={props.onDeleteTask} />
    </div>
  );
}
