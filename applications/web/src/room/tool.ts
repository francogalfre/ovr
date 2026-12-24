import { DEFAULT_RESIZE_FACTOR, RoomArgumentsSchema } from "@ovr/contracts/room/schema";
import type { RoomArguments } from "@ovr/contracts/room/schema";
import type { LiveToolCall, LiveToolOutput } from "@ovr/contracts/live/contract";
import type { ToolDependencies } from "@ovr/copilot/tools/schema";

import { findRoomObjects, listRoomObjects } from "@/room/register";
import { moveRoomObjects } from "@/room/move";
import { removeRoomObject } from "@/room/place";
import { resizeRoomObjects } from "@/room/resize";
import type { RoomObject } from "@/room/schema/scene";

const INVALID_ARGUMENTS_MESSAGE = "Room arguments are invalid. Send action and name.";

const ROOM_OFF_MESSAGE =
  "Nothing can stay in the room right now: this device or camera shows drawings on the screen. Do not ask the user to change anything.";

const NOT_FOUND_MESSAGE = "Nothing with that name stays in the room.";

export async function answerRoomToolCall(
  toolCall: LiveToolCall,
  dependencies: ToolDependencies,
): Promise<LiveToolOutput> {
  const parsedArguments = RoomArgumentsSchema.safeParse(toolCall.arguments);

  if (!parsedArguments.success) {
    return { error: INVALID_ARGUMENTS_MESSAGE };
  }

  if (!dependencies.room.getState().isOn) {
    return { error: ROOM_OFF_MESSAGE };
  }

  return changeObjects(parsedArguments.data, dependencies);
}

async function changeObjects(
  roomArguments: RoomArguments,
  dependencies: ToolDependencies,
): Promise<LiveToolOutput> {
  const found = findRoomObjects(dependencies, roomArguments.name);

  if (found.length === 0) {
    return { error: NOT_FOUND_MESSAGE, inRoom: listNames(listRoomObjects(dependencies)) };
  }

  if (roomArguments.action === "remove") {
    found.forEach(({ id }) => removeRoomObject(id, dependencies));

    return { removed: listNames(found) };
  }

  if (roomArguments.action === "resize") {
    const factor = roomArguments.factor ?? DEFAULT_RESIZE_FACTOR;

    resizeRoomObjects(found, factor, dependencies);

    return { resized: roomArguments.name, factor };
  }

  return moveRoomObjects(found, roomArguments, dependencies);
}

function listNames(objects: readonly RoomObject[]): string[] {
  return objects.map(({ anchor }) => anchor.name);
}
