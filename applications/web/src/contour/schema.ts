import type { Box, Coordinates } from "@ovr/contracts/point/schema";

export type PixelImage = {
  width: number;
  height: number;
  data: Uint8ClampedArray;
};

export type Position = {
  x: number;
  y: number;
};

export type Rectangle = {
  left: number;
  top: number;
  right: number;
  bottom: number;
};

export type OutlineTarget = {
  box: Box;
  point: Coordinates;
};

export type WorkingView = {
  crop: Rectangle;
  width: number;
  height: number;
  box: Rectangle;
  point: Position;
};

export type ViewRequest = {
  imageWidth: number;
  imageHeight: number;
  target: OutlineTarget;
};

export type SegmentRequest = {
  image: PixelImage;
  box: Rectangle;
  point: Position;
  prior?: Probability | null;
  trimap?: Uint8Array | null;
};

export type Mask = {
  width: number;
  height: number;
  pixels: Uint8Array;
};

export type Color = readonly [number, number, number];

export type Extent = Rectangle & {
  area: number;
};

export type Probability = {
  width: number;
  height: number;
  values: Float32Array;
};

export type ColorModel = {
  weight: number;
  mean: readonly [number, number, number];
  inverse: readonly [number, number, number, number, number, number];
};

export type Graph = {
  width: number;
  height: number;
  capacity: Float32Array;
  terminal: Float32Array;
};

export type FlowState = Graph & {
  tree: Int8Array;
  parent: Int32Array;
  step: Int8Array;
  queue: number[];
  orphans: number[];
};

export type Bridge = {
  source: number;
  sink: number;
  direction: number;
};

export type SegmentationCommand = {
  id: number;
  image: string;
  targets: readonly OutlineTarget[];
};

export type SegmentationResponse =
  | { kind: "outline"; id: number; outline: Coordinates[] | null }
  | { kind: "failed"; id: number }
  | { kind: "unsupported" };

export type SegmentationWorker = {
  postMessage: (command: SegmentationCommand, options?: StructuredSerializeOptions) => void;
  addEventListener: {
    (type: "message", listener: (event: MessageEvent<SegmentationResponse>) => void): void;
    (type: "error", listener: () => void): void;
  };
  terminate: () => void;
};

export type ClosablePicture = {
  close: () => void;
};

export type SegmentationTools<Picture extends ClosablePicture> = {
  decodePicture: (image: string) => Promise<Picture>;
  cutTarget: (picture: Picture, target: OutlineTarget) => Coordinates[] | null;
  reply: (response: SegmentationResponse) => void;
};

export type OutlineCutter = (
  image: string,
  targets: readonly OutlineTarget[],
) => Promise<(Coordinates[] | null)[]>;

export type OutlineService = {
  cut: OutlineCutter;
  stop: () => void;
};

export type OutlineCutterRequest = {
  createWorker: () => SegmentationWorker;
  deadlineInMilliseconds: number;
};

export type CutJob = {
  id: number;
  image: string;
  targets: readonly OutlineTarget[];
  outlines: (Coordinates[] | null)[];
  resolve: (outlines: (Coordinates[] | null)[]) => void;
};

export type CutterState = OutlineCutterRequest & {
  worker: SegmentationWorker | null;
  jobs: CutJob[];
  deadline: ReturnType<typeof setTimeout> | undefined;
  nextId: number;
  isUnsupported: boolean;
};

export type ModelReader = (image: ImageData, point: Position) => Probability | null;

export type ModelState = {
  read: ModelReader | null;
  isRequested: boolean;
};
