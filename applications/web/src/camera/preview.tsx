import { useEffect, useState } from "react";
import type { ReactElement, ReactNode, RefObject } from "react";

import { DrawingCanvas } from "@ovr/drawing/overlay/canvas";
import { drawingStore } from "@ovr/drawing/overlay/store";

import type { CameraChoice, CameraStatus, StartedCamera } from "@/camera/schema";
import { useCameraConnection } from "@/camera/connection";
import { loadRoomPreview } from "@/room/load";
import type { RoomPreviewComponent } from "@/room/load";

export type CameraPreviewProps = {
  isEnabled: boolean;
  isMirrored: boolean;
  isRoom: boolean;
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

  useCameraConnection(props);

  useEffect(
    function loadRoomPreviewWhenOpen() {
      if (!props.isRoom || !props.isEnabled || RoomPreview !== null) {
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
    [props.isRoom, props.isEnabled, RoomPreview],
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

      {props.isRoom && RoomPreview !== null && (
        <RoomPreview
          isEnabled={props.isEnabled}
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
