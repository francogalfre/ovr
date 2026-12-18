import type { CameraDevices, CameraStream, CameraTrack } from "@/camera/schema";

export type FakeCameraTrack = CameraTrack & {
  isStopped: boolean;
};

export type FakeCameraStream = CameraStream & {
  tracks: FakeCameraTrack[];
};

export type FakeCameraDevices = CameraDevices<FakeCameraStream> & {
  requestedConstraints: MediaStreamConstraints[];
};

export function createFakeCameraTrack(): FakeCameraTrack {
  const track: FakeCameraTrack = {
    isStopped: false,
    stop: () => {
      track.isStopped = true;
    },
  };

  return track;
}

export function createFakeCameraStream(): FakeCameraStream {
  const tracks = [createFakeCameraTrack(), createFakeCameraTrack()];

  return { tracks, getTracks: () => tracks };
}

export function createGrantingCameraDevices(stream: FakeCameraStream): FakeCameraDevices {
  const requestedConstraints: MediaStreamConstraints[] = [];

  return {
    requestedConstraints,
    getUserMedia: (constraints: MediaStreamConstraints) => {
      requestedConstraints.push(constraints);
      return Promise.resolve(stream);
    },
  };
}

export function createRefusingCameraDevices(errorName: string): FakeCameraDevices {
  const refusal = new Error("Camera refused");
  refusal.name = errorName;

  return {
    requestedConstraints: [],
    getUserMedia: () => Promise.reject(refusal),
  };
}
