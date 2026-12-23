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

export function StoredMemory(props: StoredMemoryProps): ReactElement {
  const { snapshot, machine, messages } = props;
  const liveTask = machine?.done === false ? machine : null;

  return (
    <div className="flex flex-col gap-5 text-sm">
      <ProfileSection profile={snapshot.profile} messages={messages} />
      <FactSection facts={snapshot.facts} messages={messages} onDelete={props.onDeleteFact} />
      <MemoryTask
        current={machine === null ? snapshot.parkedTask : liveTask}
        messages={messages}
        onDelete={props.onDeleteTask}
      />
    </div>
  );
}
