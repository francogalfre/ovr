import type { ComponentType, RefObject } from "react";

import type { RoomFailure } from "@ovr/drawing/room/state";
import type { Logger } from "@ovr/observability/schema";
import { debugLogs } from "@ovr/copilot/debug/client";

import type { CameraStatus } from "@/camera/schema";
import { readRoomKeeper } from "@/room/conversation";

export type RoomPreviewProps = {
  isEnabled: boolean;
  isResting: boolean;
  videoElementRef: RefObject<HTMLVideoElement | null>;
  onTrackChange: (track: MediaStreamTrack | null) => void;
  onStatusChange: (status: CameraStatus) => void;
};

export type RoomPreviewComponent = ComponentType<RoomPreviewProps>;

type RoomPreviewLoader = () => Promise<{ RoomPreview: RoomPreviewComponent }>;

type LoadRoomPreviewDependencies = {
  load?: RoomPreviewLoader;
  fail?: (failure: RoomFailure) => void;
  logger?: Logger;
};

export async function loadRoomPreview(
  dependencies: LoadRoomPreviewDependencies = {},
): Promise<RoomPreviewComponent | null> {
  const load = dependencies.load ?? (() => import("@/room/preview"));
  const fail = dependencies.fail ?? readRoomKeeper().fail;
  const logger = dependencies.logger ?? debugLogs.logger("room");

  try {
    const module = await load();

    return module.RoomPreview;
  } catch (error) {
    logger.warn("room.preview.failed", {
      reason: error instanceof Error ? error.message : "",
    });

    fail("failed");

    return null;
  }
}
