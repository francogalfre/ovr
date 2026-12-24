import { useEffect, useRef } from "react";
import type { ReactElement, RefObject } from "react";

import { drawingStore } from "@ovr/drawing/overlay/store";
import { solidStore } from "@ovr/drawing/solid/store";

import { startRoomView } from "@/room/view";
import { roomStore } from "@/room/store";

export type RoomLayerProps = {
  canvasRef: RefObject<HTMLCanvasElement | null>;
};

export function RoomLayer({ canvasRef }: RoomLayerProps): ReactElement {
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(
    function drawRoomOverCamera() {
      const canvas = canvasRef.current;
      const container = containerRef.current;

      if (canvas === null || container === null) {
        return;
      }

      return startRoomView({ canvas, container, store: roomStore, drawingStore, solidStore });
    },
    [canvasRef],
  );

  return (
    <div aria-hidden="true" className="pointer-events-none absolute inset-0">
      <canvas ref={canvasRef} className="absolute inset-0 size-full object-cover" />
      <div ref={containerRef} className="absolute inset-0" />
    </div>
  );
}
