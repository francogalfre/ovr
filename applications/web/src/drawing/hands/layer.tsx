import { useEffect, useRef } from "react";
import type { ReactElement, RefObject } from "react";

import { handsStore } from "@ovr/drawing/hands/store";
import { drawingStore } from "@ovr/drawing/overlay/store";

import { followHands } from "@/drawing/hands/follow";

export type HandsLayerProps = {
  videoElementRef: RefObject<HTMLVideoElement | null>;
  isMirrored: boolean;
};

export function HandsLayer({ videoElementRef, isMirrored }: HandsLayerProps): ReactElement {
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(
    function drawHandsOverCamera() {
      const container = containerRef.current;

      if (container === null) {
        return;
      }

      return followHands({ container, videoElementRef, drawingStore, handsStore });
    },
    [videoElementRef],
  );

  return (
    <div
      ref={containerRef}
      aria-hidden="true"
      className={
        isMirrored
          ? "pointer-events-none absolute inset-0 -scale-x-100"
          : "pointer-events-none absolute inset-0"
      }
    />
  );
}
