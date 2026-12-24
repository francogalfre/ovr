import { useEffect } from "react";

import { debugLogs } from "@ovr/copilot/debug/client";

import { readBrowserRoomAdapter } from "@/room/browser";
import { openRoomCamera } from "@/room/camera";
import { readRoomKeeper } from "@/room/conversation";
import type { RoomConnectionProps } from "@/room/schema/camera";
import { roomStore } from "@/room/store";
import { BROWSER_TIMERS } from "@/session/timers";

export function useRoomConnection(props: RoomConnectionProps): void {
  const { isOpen, isResting, canvasRef, videoElementRef } = props;
  const { onTrackChange, onStatusChange } = props;

  useEffect(
    function connectRoomCameraToVideo() {
      const canvas = canvasRef.current;
      const videoElement = videoElementRef.current;

      if (!isOpen || canvas === null) {
        return;
      }

      const closeRoom = openRoomCamera({
        adapter: readBrowserRoomAdapter(),
        store: roomStore,
        canvas,
        readTime: () => performance.now(),
        showStream: (stream) => {
          if (videoElement !== null) {
            videoElement.srcObject = stream;
          }

          onTrackChange(stream.getVideoTracks()[0] ?? null);
        },
        reportStatus: onStatusChange,
        fail: readRoomKeeper().fail,
        timers: BROWSER_TIMERS,
        logger: debugLogs.logger("room"),
      });

      return () => {
        closeRoom();

        if (videoElement !== null) {
          videoElement.srcObject = null;
        }

        onTrackChange(null);
      };
    },
    [isOpen, canvasRef, videoElementRef, onTrackChange, onStatusChange],
  );

  useEffect(
    function restRoomWhileNothingToShow() {
      readBrowserRoomAdapter().rest(isResting);
    },
    [isResting],
  );
}
