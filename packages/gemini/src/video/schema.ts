export type FrameSource = {
  captureJpegBase64: () => string | null;
  stop: () => void;
};

export type FrameEnvironment = {
  createSource: (track: MediaStreamTrack) => FrameSource;
  schedule: (callback: () => void, intervalInMilliseconds: number) => number;
  cancel: (handle: number) => void;
};

export type CameraFramesCallbacks = {
  onFrame: (jpegBase64: string) => void;
};

export type CameraFrames = {
  setTrack: (track: MediaStreamTrack | null) => void;
  close: () => void;
};

export type CameraFramesFactory = (callbacks: CameraFramesCallbacks) => CameraFrames;

export type FrameSurface = {
  video: HTMLVideoElement;
  canvas: HTMLCanvasElement;
  context: CanvasRenderingContext2D;
};

export type PlayableVideo = Pick<HTMLVideoElement, "play">;
