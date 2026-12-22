import { useState } from "react";

import type { SessionCamera } from "@/session/schema";

export function useSessionCamera(): SessionCamera {
  const [cameraTrack, updateCameraTrack] = useState<MediaStreamTrack | null>(null);
  const [isCameraEnabled, setIsCameraEnabled] = useState(true);

  return {
    hasCamera: cameraTrack !== null,
    isCameraEnabled,
    sharedTrack: isCameraEnabled ? cameraTrack : null,
    updateCameraTrack,
    toggleCamera: () => setIsCameraEnabled((isEnabled) => !isEnabled),
  };
}
