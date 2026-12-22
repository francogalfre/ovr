import type { ReferenceFrame } from "@ovr/contracts/overlay/drawing";
import type { NormalizedPoint } from "@ovr/contracts/overlay/schema";
import type { PointFound } from "@ovr/contracts/point/schema";

import type { ToolDependencies } from "@/tools/schema";

export type SearchClock = {
  now: () => number;
  wait: (milliseconds: number) => Promise<void>;
};

export type SearchMemory = {
  key: string;
  missedCallCount: number;
  askedFrame: ReferenceFrame | null;
  endedAtInMilliseconds: number;
};

export type SearchStore = {
  begin: () => () => boolean;
  cancel: () => void;
  recall: (key: string, nowInMilliseconds: number) => SearchMemory;
  remember: (memory: SearchMemory) => void;
};

export type SearchTarget = {
  name: string;
  label: string;
};

export type ScreenSide = "left" | "right" | "top" | "bottom";

export type Placement =
  | { kind: "visible"; point: NormalizedPoint }
  | { kind: "gone"; side: ScreenSide }
  | { kind: "unverified" };

export type Sighting = {
  target: SearchTarget;
  found: PointFound;
};

export type Marking = {
  target: SearchTarget;
  point: NormalizedPoint;
};

export type LookAnswer =
  | { kind: "answer"; found: readonly PointFound[]; frame: ReferenceFrame }
  | { kind: "failure"; message: string };

export type SearchOutcome =
  | { kind: "found"; markings: readonly Marking[]; frame: ReferenceFrame }
  | { kind: "unsure"; target: SearchTarget; side: ScreenSide | null }
  | { kind: "gone"; target: SearchTarget; side: ScreenSide }
  | { kind: "unmarked"; target: SearchTarget }
  | { kind: "missed"; reason: string | null }
  | { kind: "failed"; reason: string; advice: string }
  | { kind: "stopped"; reason: string };

export type SearchRequest = {
  targets: readonly SearchTarget[];
  dependencies: ToolDependencies;
  isLatest: () => boolean;
  askedFrame: ReferenceFrame | null;
};

export type Search = SearchRequest & {
  cameraSource: MediaProvider | null;
  startedAtInMilliseconds: number;
  requestCount: number;
  answerCount: number;
  sentAtInMilliseconds: number;
  pending: Promise<LookAnswer> | null;
  sharpestSharpness: number;
  blurredSinceInMilliseconds: number | null;
  unreadableReason: string | null;
  failureMessage: string | null;
  unmarked: SearchTarget | null;
};

export type SearchReport = {
  outcome: SearchOutcome;
  askedFrame: ReferenceFrame | null;
};
