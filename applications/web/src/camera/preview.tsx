import { useEffect, useState } from "react";
import type { ReactElement, ReactNode, RefObject } from "react";

import type { RoomState } from "@ovr/drawing/room/state";
import { DrawingCanvas } from "@ovr/drawing/overlay/canvas";
import { drawingStore } from "@ovr/drawing/overlay/store";
import { solidStore } from "@ovr/drawing/solid/store";

import type { CameraChoice, CameraStatus, StartedCamera } from "@/camera/schema";
import { useCameraConnection } from "@/camera/connection";
import { loadRoomPreview } from "@/room/load";
import type { RoomPreviewComponent } from "@/room/load";
import { listRoomObjects } from "@/room/register";

export type CameraPreviewProps = {
  isEnabled: boolean;
  isMirrored: boolean;
  room: RoomState;
  isResting: boolean;
  choice: CameraChoice;
  startedCamera?: Promise<StartedCamera<MediaStream>> | null;
  onTrackChange: (track: MediaStreamTrack | null) => void;
  onStatusChange: (status: CameraStatus) => void;
  videoElementRef: RefObject<HTMLVideoElement | null>;
  children?: ReactNode;
};

export function CameraPreview(props: CameraPreviewProps): ReactElement {
  const { videoElementRef } = props;
  const [RoomPreview, setRoomPreview] = useState<RoomPreviewComponent | null>(null);

  const isRoom = props.room.isOn;

  useCameraConnection({ ...props, isRoom });

  useEffect(
    function loadRoomPreviewWhenOpen() {
      if (!isRoom || !props.isEnabled || RoomPreview !== null) {
        return;
      }

      let isCurrent = true;

      void loadRoomPreview().then((component) => {
        if (isCurrent && component !== null) {
          setRoomPreview(() => component);
        }
      });

      return () => {
        isCurrent = false;
      };
    },
    [isRoom, props.isEnabled, RoomPreview],
  );

  return (
    <section className="absolute inset-0">
      <video
        ref={videoElementRef}
        autoPlay
        muted
        playsInline
        data-mirrored={props.isMirrored}
        className={
          props.isMirrored ? "size-full -scale-x-100 object-cover" : "size-full object-cover"
        }
      />

      {isRoom && RoomPreview !== null && (
        <RoomPreview
          key={props.room.run}
          isEnabled={props.isEnabled && props.room.status !== "waiting"}
          isResting={props.isResting && listRoomObjects({ drawingStore, solidStore }).length === 0}
          videoElementRef={videoElementRef}
          onTrackChange={props.onTrackChange}
          onStatusChange={props.onStatusChange}
        />
      )}

      {props.children}

      <DrawingCanvas
        videoElement={videoElementRef}
        drawingStore={drawingStore}
        isMirrored={props.isMirrored}
      />
    </section>
  );
}
