import type { RoomEntryRequest } from "@/room/schema/state";

export async function enterRoom(request: RoomEntryRequest): Promise<void> {
  const { store, releaseCamera, requestPermission, logger } = request;
  const entry = store.beginEntry();
  let isAllowed = false;

  try {
    isAllowed = await requestPermission();
  } catch (error) {
    logger.warn("room.entry.failed", {
      reason: error instanceof Error ? error.message : "",
    });

    if (store.isEntryCurrent(entry)) {
      store.turnOff("failed");
    }

    return;
  }

  if (!store.isEntryCurrent(entry)) {
    return;
  }

  if (!isAllowed) {
    store.turnOff("denied");
    return;
  }

  if (store.getState().isOn) {
    return;
  }

  releaseCamera();
  store.turnOn();
}
