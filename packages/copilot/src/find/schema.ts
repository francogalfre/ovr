import type { ReferenceFrame } from "@ovr/contracts/overlay/drawing";
import type { NormalizedPoint, PixelPoint, PixelSize } from "@ovr/contracts/overlay/schema";
import type { PointFound } from "@ovr/contracts/point/schema";
import type { Provider } from "@ovr/contracts/provider/schema";
import type { OverlayCapture, OverlayPointLookup } from "@ovr/drawing/overlay/schema";

export type SearchClock = {
  now: () => number;
  wait: (milliseconds: number) => Promise<void>;
};

export type SearchView = {
  readViewport: () => { videoSize: PixelSize; displaySize: PixelSize };
  isMirrored: boolean;
};

export type SearchPorts = SearchView & {
  provider: Provider;
  apiKey: string;
  capture: OverlayCapture;
  captureReference?: () => ReferenceFrame | null;
  findPoints: OverlayPointLookup;
  searchStore: SearchStore;
  searchClock: SearchClock;
  isCurrentSession: () => boolean;
  isSameCamera: () => boolean;
  isCameraLive: () => boolean;
  isPageHidden: () => boolean;
  readCameraSource: () => MediaProvider | null;
};

export type MissedCalls = {
  key: string;
  count: number;
  endedAtInMilliseconds: number;
};

export type AskedView = {
  key: string;
  frame: ReferenceFrame;
  askedAtInMilliseconds: number;
};

export type SearchFailure = {
  count: number;
  message: string;
};

export type LookRequest = {
  key: string;
  frame: ReferenceFrame;
  nowInMilliseconds: number;
  answer: Promise<LookAnswer>;
};

export type SearchStore = {
  begin: () => () => boolean;
  supersede: () => void;
  cancel: () => void;
  countMissedCalls: (key: string, nowInMilliseconds: number) => number;
  recordMissedCalls: (missedCalls: MissedCalls) => void;
  trackRequest: (request: LookRequest) => void;
  countExtraRequest: (nowInMilliseconds: number) => void;
  isRequestInFlight: () => boolean;
  countRecentRequests: (nowInMilliseconds: number) => number;
  readLastSentAt: () => number;
  readAskedFrame: (key: string, nowInMilliseconds: number) => ReferenceFrame | null;
  forgetView: () => void;
  readFailure: () => SearchFailure;
  reset: () => void;
};

export type ViewExpiry = (dropView: () => void) => void;

export type SearchStoreState = {
  keyChangeCount: number;
  attemptCount: number;
  inFlightCount: number;
  sentAtInMilliseconds: number[];
  missedCalls: MissedCalls | null;
  askedView: AskedView | null;
  failure: SearchFailure;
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

export type MotionMatch = {
  shift: PixelPoint;
  error: number;
};

export type Sighting = {
  target: SearchTarget;
  found: PointFound;
};

export type Doubt = {
  target: SearchTarget;
  confidence: number;
};

export type Marking = {
  target: SearchTarget;
  point: NormalizedPoint;
};

export type Judgement = {
  outcome?: SearchOutcome;
  unmarked?: SearchTarget;
  doubt?: Doubt;
  unreadableReason?: string;
};

export type LookAnswer =
  | { kind: "answer"; found: readonly PointFound[]; frame: ReferenceFrame }
  | { kind: "failure"; message: string };

export type SearchOutcome =
  | { kind: "found"; markings: readonly Marking[]; frame: ReferenceFrame }
  | { kind: "unsure"; target: SearchTarget }
  | { kind: "gone"; target: SearchTarget; side: ScreenSide }
  | { kind: "unmarked"; target: SearchTarget }
  | { kind: "missed"; reason: string | null }
  | { kind: "limited" }
  | { kind: "failed"; reason: string; advice: string }
  | { kind: "stopped"; reason: string };

export type SearchRequest = {
  key: string;
  targets: readonly SearchTarget[];
  ports: SearchPorts;
  isLatest: () => boolean;
};

export type FrameGate = {
  sharpestSharpness: number;
  blurredSinceInMilliseconds: number | null;
};

export type FrameChoice = FrameGate & {
  frame: ReferenceFrame | null;
  unreadableReason: string | null;
};

export type Search = SearchRequest &
  FrameGate & {
    cameraSource: MediaProvider | null;
    failureCountAtStart: number;
    startedAtInMilliseconds: number;
    requestCount: number;
    answerCount: number;
    pending: Promise<LookAnswer> | null;
    unreadableReason: string | null;
    failureMessage: string | null;
    unmarked: SearchTarget | null;
    doubt: Doubt | null;
  };

export type FinishedSearch = {
  callId: string;
  key: string;
  outcome: SearchOutcome;
};
