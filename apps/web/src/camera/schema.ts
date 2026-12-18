export type CameraFacing = "user" | "environment";

export type CameraStatus = "starting" | "live" | "denied" | "failed";

export type CameraTrack = {
  stop: () => void;
};

export type CameraStream = {
  getTracks: () => CameraTrack[];
};

export type CameraDevices<Stream extends CameraStream> = {
  getUserMedia: (constraints: MediaStreamConstraints) => Promise<Stream>;
};

export type CameraStreamRequest<Stream extends CameraStream> = {
  mediaDevices: CameraDevices<Stream>;
  facing: CameraFacing;
};

export type CameraPreviewRequest<Stream extends CameraStream> = {
  mediaDevices: CameraDevices<Stream>;
  facing: CameraFacing;
  showStream: (stream: Stream) => void;
  reportStatus: (status: CameraStatus) => void;
};
