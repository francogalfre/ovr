import { ERASE_MARKER_NAME, ERASE_MARKER_VALUE } from "@ovr/copilot/memory/limits";
import type { EraseMarker } from "@ovr/copilot/memory/schema";
import type { PreferenceStorage } from "@ovr/copilot/preference/schema";

export function createEraseMarker(storage: PreferenceStorage | null): EraseMarker {
  return {
    isPending: () => {
      try {
        return storage !== null && storage.getItem(ERASE_MARKER_NAME) !== null;
      } catch {
        return false;
      }
    },
    mark: () => {
      try {
        storage?.setItem(ERASE_MARKER_NAME, ERASE_MARKER_VALUE);
      } catch {
        return;
      }
    },
    clear: () => {
      try {
        storage?.removeItem(ERASE_MARKER_NAME);
      } catch {
        return;
      }
    },
  };
}
