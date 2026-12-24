import type { Group } from "three";

import type { HandSide } from "@ovr/contracts/hands/schema";
import type { PixelPoint, PixelSize } from "@ovr/contracts/overlay/schema";

import type { Cue } from "@ovr/drawing/hands/cue";
import type { Ghost, Skin } from "@ovr/drawing/hands/ghost/pass";
import type { HandAsset, HandRig } from "@ovr/drawing/hands/model/rig";
import type { Arm } from "@ovr/drawing/hands/model/arm";
import type { Motion } from "@ovr/drawing/hands/motion/build";
import type { HandsEntry } from "@ovr/drawing/hands/store";

export type HandPlacement = HandsEntry & {
  id: string;
  center: PixelPoint;
  widthInPixels: number;
  heightInPixels: number;
  turnInRadians: number;
  opacity: number;
};

export type Actor = {
  entry: HandsEntry;
  anchor: Group;
  shade: Group;
  mover: Group;
  rig: HandRig;
  arm: Arm;
  skins: readonly Skin[];
  motion: Motion;
  cue: Cue | null;
  pixelsPerMeter: number;
  widthInPixels: number;
};

export type ActorRequest = {
  placement: HandPlacement;
  picture: PixelSize;
  pixelsPerMeter: number | undefined;
  atLeastSeconds: number;
  asset: HandAsset;
  ghost: Ghost;
};

export type HandAssets = Record<HandSide, HandAsset>;

export type HandsStageEnvironment = {
  document: Document;
  pixelRatio: number;
  reducedMotion: MediaQueryList;
  onContextLost: () => void;
  readTimeInMilliseconds: () => number;
};

export type HandsStage = {
  show: (placements: readonly HandPlacement[], canvasSize: PixelSize) => void;
  dispose: () => void;
};
