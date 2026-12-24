import type { RefObject } from "react";

import type { DrawingStore } from "@ovr/contracts/overlay/drawing";

import type { HandsStore } from "@ovr/drawing/hands/schema";

export type HandsFollowRequest = {
  container: HTMLDivElement;
  videoElementRef: RefObject<HTMLVideoElement | null>;
  drawingStore: DrawingStore;
  handsStore: HandsStore;
};
