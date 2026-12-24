import type { Quaternion, Vector3 } from "three";

import type { HandAction, HandOrder, HandSide, HandsArguments } from "@ovr/contracts/hands/schema";
import type { LiveToolOutput } from "@ovr/contracts/live/contract";
import type { DrawingStore, ReferenceFrame } from "@ovr/contracts/overlay/drawing";
import type { PixelSize } from "@ovr/contracts/overlay/schema";
import type { PointFound } from "@ovr/contracts/point/schema";

import type { HandsStage } from "@ovr/drawing/hands/scene/schema";
import type { ObjectDependencies } from "@ovr/drawing/object/schema";
import type { OverlayToolDependencies } from "@ovr/drawing/overlay/schema";

export type HandsDependencies = OverlayToolDependencies &
  Pick<ObjectDependencies, "checkSolidSupport" | "solidStore" | "solidClock"> & {
    handsStore: HandsStore;
  };

export type HandsOptions = { shouldKeep: boolean };

export type HandsRun = {
  callId: string;
  request: HandsArguments;
  dependencies: HandsDependencies;
  shouldKeep: boolean;
  generation: number;
  clearCount: number;
};

export type HandsAnswer = { output: LiveToolOutput; missing: string[] };

export type HandsShow = {
  key: string;
  callId: string;
  generation: number;
  clearCount: number;
  answer: Promise<HandsAnswer>;
  isSettled: boolean;
};

export type Target = {
  readonly radius: number;
  readonly halfHeight: number;
  readonly axis: Vector3;
  readonly from: Vector3;
  readonly room: number;
};

export type PictureBox = {
  readonly x: number;
  readonly y: number;
  readonly width: number;
  readonly height: number;
};

export type Picture = { readonly width: number; readonly height: number };

export type Placement = { readonly pixelsPerMeter: number; readonly target: Target };

export type PlaceRequest = {
  action: HandAction;
  box: PictureBox;
  picture: Picture;
  pixelsPerMeter?: number | undefined;
};

export type Opposition = {
  fingers: readonly FingerName[];
  gap?: number;
};

export type Basis = { readonly x: Vector3; readonly y: Vector3; readonly z: Vector3 };

export type Bone = { readonly position: Vector3; readonly rotation: Quaternion };

export type PosedHand = ReadonlyMap<string, Bone>;

export type Chain = {
  bases: readonly Basis[];
  hint: Vector3;
  names: readonly [string, ...string[]];
};

export type HandsEntry = {
  action: HandAction;
  showId: string;
  order: HandOrder;
  index: number;
};

export type HandsStore = {
  begin: () => number;
  isCurrent: (generation: number) => boolean;
  add: (drawingId: string, entry: HandsEntry) => void;
  find: (drawingId: string) => HandsEntry | null;
  remove: (drawingId: string) => void;
  listIds: () => string[];
  keepShow: (show: HandsShow) => void;
  readShow: () => HandsShow | null;
  forgetShow: () => void;
};

export type Cue = { points: readonly Vector3[]; isTapered: boolean };

export type TargetSearch = {
  points: ReadonlyMap<string, PointFound>;
  reference: ReferenceFrame | null;
};

export type Addition = {
  run: HandsRun;
  action: HandAction;
  index: number;
  found: PointFound;
  reference: TargetSearch["reference"];
};

export type Surface = (point: Vector3) => number;

export type Fitting = { posture: Pose; surface: Surface };

export type HandsSyncRequest = {
  drawingStore: DrawingStore;
  handsStore: HandsStore;
  readCanvasSize: () => PixelSize;
  readVideoSize: () => PixelSize;
  createStage: (onContextLost: () => void) => Promise<HandsStage>;
  reportFailure: (reason: string) => void;
  readTimeInMilliseconds: () => number;
  startRepeating: (task: () => void, intervalInMilliseconds: number) => () => void;
};

export type HandsSync = { stop: () => void };

export type SyncState = {
  request: HandsSyncRequest;
  stage: Promise<HandsStage> | null;
  stopRefreshing: (() => void) | null;
  restartCount: number;
  lostAtInMilliseconds: number;
};

export type FingerName = "thumb" | "index" | "middle" | "ring" | "pinky";

export type Skeleton = {
  readonly side: HandSide;
  readonly joints: ReadonlyMap<string, Vector3>;
};

export type FingerAngles = readonly [bend: number, spread: number, middle: number, end: number];

export type ThumbAngles = readonly [
  out: number,
  fore: number,
  roll: number,
  knuckle: number,
  end: number,
];

export type Pose = {
  readonly thumb: ThumbAngles;
  readonly index: FingerAngles;
  readonly middle: FingerAngles;
  readonly ring: FingerAngles;
  readonly pinky: FingerAngles;
};

export type Limit = readonly [low: number, high: number];
