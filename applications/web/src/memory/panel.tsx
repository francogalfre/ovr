import { useSyncExternalStore } from "react";
import type { ReactElement } from "react";

import { MemoryEraser } from "@/memory/eraser";
import { selectMemoryMessages } from "@/memory/messages";
import type { MemoryPorts } from "@/memory/schema";
import { StoredMemory } from "@/memory/stored";
import { MemoryToggle } from "@/memory/toggle";

export type MemoryPanelProps = {
  ports: MemoryPorts;
  language: string;
  onClose: () => void;
};

export function MemoryPanel({ ports, language, onClose }: MemoryPanelProps): ReactElement {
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

  function eraseAndClose(): void {
    onClose();
    void ports.eraseEverything();
  }

  return (
    <div className="flex flex-col gap-5">
      <MemoryToggle
        label={messages.remember}
        hint={messages.kept}
        isChecked={snapshot.isPersistent}
        onCheckedChange={(isChecked) => void memoryStore.setPersistent(isChecked)}
      />
      {snapshot.hasStorageFailed ? (
        <p role="alert" className="text-sm text-wrong">
          {messages.failed}
        </p>
      ) : null}
      <StoredMemory
        snapshot={snapshot}
        machine={machine}
        messages={messages}
        onDeleteFact={(fact) => void memoryStore.deleteFact(fact)}
      />
      <MemoryEraser messages={messages} onErase={eraseAndClose} />
    </div>
  );
}
