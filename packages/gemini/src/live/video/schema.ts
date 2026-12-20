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
