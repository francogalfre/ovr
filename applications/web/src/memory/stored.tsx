import type { ReactElement } from "react";

import type { MemoryFact } from "@ovr/contracts/memory/schema";
import type { TaskMachine } from "@ovr/shared/guide/schema";

import type { MemoryLanguageMessages, MemorySnapshot } from "@/memory/schema";
import { MemoryTask } from "@/memory/task";
import { FactSection } from "@/memory/facts";
import { ProfileSection } from "@/memory/profile";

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
  const mayHoldUnseenMemory = snapshot.isSavedMemoryUnread || snapshot.hasEraseFailed;

  if (!hasProfile && snapshot.facts.length === 0 && shownTask === null) {
    return mayHoldUnseenMemory ? null : (
      <p className="border-t border-gris/25 pt-4 text-sm text-gris">{messages.nothing}</p>
    );
  }

  return (
    <div className="flex flex-col gap-4 border-t border-gris/25 pt-4 text-sm">
      <ProfileSection profile={snapshot.profile} messages={messages} />
      <FactSection facts={snapshot.facts} messages={messages} onDelete={props.onDeleteFact} />
      <MemoryTask current={shownTask} messages={messages} onDelete={props.onDeleteTask} />
    </div>
  );
}
