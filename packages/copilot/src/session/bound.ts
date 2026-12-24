import { FIND_TOOL_NAME } from "@ovr/shared/tools/find";
import { HANDS_TOOL_NAME } from "@ovr/shared/tools/hands";
import { OBJECT_TOOL_NAME } from "@ovr/shared/tools/object";
import { OVERLAY_TOOL_NAME } from "@ovr/shared/tools/overlay";
import { ROOM_TOOL_NAME } from "@ovr/shared/tools/room";
import { SKETCH_TOOL_NAME } from "@ovr/shared/tools/sketch";
import type { LiveToolOutput } from "@ovr/contracts/live/contract";
import type { CameraBoundRequest } from "@ovr/copilot/session/schema";

const CAMERA_STARTING_OUTPUT = {
  error: "The camera is still starting, so nothing was shown. Wait a moment and try again.",
};

const CAMERA_CHANGED_OUTPUT = {
  error: "The camera changed while drawing, so nothing was shown. Try again on the new view.",
};

const CAMERA_BOUND_TOOL_NAMES: ReadonlySet<string> = new Set([
  OVERLAY_TOOL_NAME,
  FIND_TOOL_NAME,
  SKETCH_TOOL_NAME,
  OBJECT_TOOL_NAME,
  HANDS_TOOL_NAME,
  ROOM_TOOL_NAME,
]);

export async function answerOnLiveCamera(request: CameraBoundRequest): Promise<LiveToolOutput> {
  const { camera, answer } = request;
  const isCameraBound = CAMERA_BOUND_TOOL_NAMES.has(request.toolName);
  const generation = camera.readCameraGeneration();
  const isSameCamera = (): boolean => camera.readCameraGeneration() === generation;

  if (isCameraBound && camera.isCameraStarting()) {
    return CAMERA_STARTING_OUTPUT;
  }

  const output = await answer(isSameCamera);

  return isCameraBound && !isSameCamera() ? CAMERA_CHANGED_OUTPUT : output;
}
