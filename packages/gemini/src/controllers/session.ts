import type { LiveSession } from "@ovr/contracts/live/contract";
import { changeCamera } from "@ovr/gemini/controllers/camera";
import { closeSession } from "@ovr/gemini/controllers/close";
import {
  createSessionEventHandler,
  createSessionToolResults,
} from "@ovr/gemini/controllers/handlers";
import { createSessionRuntime } from "@ovr/gemini/controllers/runtime";
import { connectSession } from "@ovr/gemini/controllers/setup";
import type { GeminiInteractionsOptions } from "@ovr/gemini/options";

export function createGeminiLiveSession(options: GeminiInteractionsOptions): LiveSession {
  const runtime = createSessionRuntime(options);
  const toolResults = createSessionToolResults(runtime);
  const handleServerEvent = createSessionEventHandler(runtime, toolResults);

  return {
    connect: (connection) => connectSession(runtime, { connection, handleServerEvent }),
    setCamera: (track) => changeCamera(runtime, track),
    respondToTool: toolResults.respondToTool,
    addContext: toolResults.addContext,
    setResumeContext: () => undefined,
    close: () => closeSession(runtime),
    subscribe: runtime.events.subscribe,
  };
}
