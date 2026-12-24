import { createToolHarness as createSharedToolHarness } from "@ovr/copilot/tests/tools/fakes";
import type { ToolDependencies } from "@ovr/copilot/tools/schema";

import { answerObjectToolCall } from "@/drawing/solid/tool";
import { placeRoomSketches } from "@/room/sketch";
import { createRoomStore } from "@/room/store";
import { answerRoomToolCall } from "@/room/tool";

export function createToolHarness(overrides: Partial<ToolDependencies> = {}) {
  return createSharedToolHarness({
    room: createRoomStore(),
    answerObject: answerObjectToolCall,
    answerRoom: answerRoomToolCall,
    placeRoomSketches,
    ...overrides,
  });
}
