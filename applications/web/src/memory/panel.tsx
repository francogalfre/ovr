import { useSyncExternalStore } from "react";
import type { ReactElement } from "react";

import { MemoryAlert } from "@/memory/alert";
import { MemoryEraser } from "@/memory/eraser";
import { selectMemoryMessages } from "@/memory/messages";
import type { MemoryPorts } from "@/memory/schema";
import { StoredMemory } from "@/memory/stored";
import { MemoryToggle } from "@/memory/toggle";

export type MemoryPanelProps = {
  ports: MemoryPorts;
  language: string;
  onErased: () => void;
};

export function MemoryPanel({ ports, language, onErased }: MemoryPanelProps): ReactElement {
  const { memoryStore, taskStore } = ports;
  const snapshot = useSyncExternalStore(
    memoryStore.subscribe,
    memoryStore.getSnapshot,
    memoryStore.getSnapshot,
  );
  const machine = useSyncExternalStore(
    taskStore.subscribe,
    taskStore.getMachine,
    taskStore.getMachine,
  );
  const messages = selectMemoryMessages(language);

  async function erase(): Promise<void> {
    if (await ports.eraseEverything()) {
      onErased();
    }
  }

  return (
    <div className="flex flex-col gap-5">
      <MemoryToggle
        label={messages.remember}
        hint={messages.kept}
        isChecked={snapshot.isPersistent || snapshot.isTurningOn}
        onCheckedChange={(isChecked) => void memoryStore.setPersistent(isChecked)}
      />
      <MemoryAlert snapshot={snapshot} messages={messages} />
      <StoredMemory
        snapshot={snapshot}
        machine={machine}
        messages={messages}
        onDeleteFact={(fact) => void memoryStore.deleteFact(fact)}
        onDeleteTask={ports.deleteTask}
      />
      <MemoryEraser messages={messages} isBusy={snapshot.isErasing} onErase={() => void erase()} />
    </div>
  );
}
