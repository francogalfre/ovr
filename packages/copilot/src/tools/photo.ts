import { z } from "zod";

import type { LiveToolCall, LiveToolOutput } from "@ovr/contracts/live/contract";
import type { PhotoInput, PhotoReading } from "@ovr/live/photo/schema";
import { buildGuideTask } from "@ovr/shared/guide/convert";
import { start } from "@ovr/shared/guide/machine";
import { takeFrame } from "@ovr/drawing/frame/take";
import {
  MAXIMUM_PHOTO_GOAL_LENGTH,
  PHOTO_CAPTURE_WIDTH_IN_PIXELS,
} from "@ovr/copilot/tools/limits";
import type { ToolDependencies } from "@ovr/copilot/tools/schema";
import { describeReading } from "@ovr/copilot/tools/summary";
import { enterStep } from "@ovr/copilot/tools/task";

const UNUSABLE_CAMERA_ADVICE = "Ask the user to fix that, then call read_photo again.";

const STALE_READ_OUTPUT = {
  read: "discarded",
  reason: "The task or the camera changed while reading. Nothing started.",
};

const TASK_IN_PROGRESS_OUTPUT = {
  read: "nothing",
  reason: "A task is in progress and reading would replace it.",
  advice: "Ask the user. If they agree, call read_photo again with replace true.",
};

export const ReadPhotoArgumentsSchema = z.object({
  goal: z
    .string()
    .transform((text) => text.replaceAll(/\s+/gu, " ").trim().slice(0, MAXIMUM_PHOTO_GOAL_LENGTH))
    .pipe(z.string().min(1))
    .optional()
    .catch(undefined),
  replace: z.boolean().catch(false),
});

export async function answerReadPhotoToolCall(
  toolCall: LiveToolCall,
  dependencies: ToolDependencies,
): Promise<LiveToolOutput> {
  const { goal, replace } = ReadPhotoArgumentsSchema.parse(toolCall.arguments);
  const isTaskRunning = dependencies.taskStore.getMachine()?.done === false;

  if (isTaskRunning && !replace) {
    return TASK_IN_PROGRESS_OUTPUT;
  }

  const isRelevant = watchRelevance(dependencies);
  const frame = await takeFrame(dependencies, PHOTO_CAPTURE_WIDTH_IN_PIXELS);

  if ("reason" in frame) {
    return { read: "nothing", reason: frame.reason, advice: UNUSABLE_CAMERA_ADVICE };
  }

  const reading = await dependencies.readPhoto(buildPhotoInput(frame.image, goal, dependencies));

  if (!isRelevant()) {
    return STALE_READ_OUTPUT;
  }

  return startReading(toolCall.callId, reading, dependencies);
}

function watchRelevance(dependencies: ToolDependencies): () => boolean {
  const isLatestRead = dependencies.taskStore.beginRead();
  const cameraSource = dependencies.readCameraSource();

  return () =>
    isLatestRead() &&
    dependencies.isCurrentSession() &&
    dependencies.isSameCamera() &&
    dependencies.readCameraSource() === cameraSource;
}

function buildPhotoInput(
  image: string,
  goal: string | undefined,
  { provider, apiKey, language }: ToolDependencies,
): PhotoInput {
  return { provider, apiKey, image, language, goal };
}

async function startReading(
  callId: string,
  reading: PhotoReading,
  dependencies: ToolDependencies,
): Promise<LiveToolOutput> {
  if (reading.outcome === "refused") {
    return { read: "nothing", reason: reading.reason, advice: reading.advice };
  }

  const machine = start(buildGuideTask(reading.guide));
  const summary = describeReading(reading);
  const entered = await enterStep(callId, machine, dependencies);

  return { ...summary, ...z.record(z.string(), z.json()).parse(entered) };
}
