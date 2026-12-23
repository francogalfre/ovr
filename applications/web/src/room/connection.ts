import { useEffect } from "react";

import { debugLogs } from "@/debug/client";
import { readBrowserRoomAdapter } from "@/room/browser";
import { openRoomCamera } from "@/room/camera";
import type { RoomConnectionProps } from "@/room/schema/camera";
import { roomStore } from "@/room/store";

export function useRoomConnection(props: RoomConnectionProps): void {
  const { isOpen, canvasRef, videoElementRef, onTrackChange, onStatusChange } = props;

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
}
