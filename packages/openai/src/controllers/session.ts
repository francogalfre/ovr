import type { LiveSession } from "@ovr/contracts/live/contract";
import { changeCamera } from "@ovr/openai/controllers/camera";
import { connectSession } from "@ovr/openai/controllers/connect";
import { addSessionContext } from "@ovr/openai/controllers/context";
import { closeSession } from "@ovr/openai/controllers/lifecycle";
import { createSessionRuntime } from "@ovr/openai/controllers/runtime";
import { respondToToolCall } from "@ovr/openai/controllers/tools";
import type { OpenAILiveSessionOptions } from "@ovr/openai/options";

export function createOpenAILiveSession(options: OpenAILiveSessionOptions): LiveSession {
  const runtime = createSessionRuntime(options);

  return {
    connect: (connection) => connectSession(runtime, connection),
    setCamera: (track) => changeCamera(runtime, track),
    respondToTool: (callId, output) => respondToToolCall(runtime, callId, output),
    addContext: (context) => addSessionContext(runtime, context),
    setResumeContext: (context) => {
      runtime.resumeContext = context;
    },
    close: () => closeSession(runtime),
    subscribe: runtime.events.subscribe,
  };
}
