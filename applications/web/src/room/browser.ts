import { debugLogs } from "@ovr/copilot/debug/client";

import { createEngineAdapter } from "@/room/engine";
import { createEngineLoader } from "@/room/loader";
import type { RoomAdapter } from "@/room/schema/camera";

let adapter: RoomAdapter | null = null;

export function readBrowserRoomAdapter(): RoomAdapter {
  adapter ??= createEngineAdapter({
    loadEngine: createEngineLoader<HTMLScriptElement>(window, document, debugLogs.logger("room")),
  });

  return adapter;
}
