import type { ComponentType, RefObject } from "react";

import type { Logger } from "@ovr/observability/schema";

import type { CameraStatus } from "@/camera/schema";
import { debugLogs } from "@/debug/client";
import type { RoomStore } from "@/room/schema/state";
import { roomStore } from "@/room/store";

export type RoomPreviewProps = {
  isEnabled: boolean;
  videoElementRef: RefObject<HTMLVideoElement | null>;
  onTrackChange: (track: MediaStreamTrack | null) => void;
  onStatusChange: (status: CameraStatus) => void;
};

export type RoomPreviewComponent = ComponentType<RoomPreviewProps>;

type RoomPreviewLoader = () => Promise<{ RoomPreview: RoomPreviewComponent }>;

type LoadRoomPreviewDependencies = {
  load?: RoomPreviewLoader;
  store?: RoomStore;
  logger?: Logger;
};

export async function loadRoomPreview(
  dependencies: LoadRoomPreviewDependencies = {},
): Promise<RoomPreviewComponent | null> {
  const load = dependencies.load ?? (() => import("@/room/preview"));
  const store = dependencies.store ?? roomStore;
  const logger = dependencies.logger ?? debugLogs.logger("room");

  try {
    const module = await load();

    return module.RoomPreview;
  } catch (error) {
    logger.warn("room.preview.failed", {
      reason: error instanceof Error ? error.message : "",
    });

    if (store.getState().isOn) {
      store.turnOff("failed");
    }

    return null;
  }
}
