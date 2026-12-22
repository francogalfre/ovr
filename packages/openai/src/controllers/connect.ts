import type { LiveSessionConnection } from "@ovr/contracts/live/contract";
import { connectAttempt } from "@ovr/openai/controllers/attempt";
import { discardAttempt, failSession } from "@ovr/openai/controllers/lifecycle";
import type { SessionRuntime } from "@ovr/openai/controllers/schema";

export async function connectSession(
  runtime: SessionRuntime,
  connection: LiveSessionConnection,
): Promise<void> {
  if (runtime.connection !== null || runtime.isClosed) {
    throw new Error("OpenAI Live session cannot connect in its current state");
  }

  runtime.connection = connection;
  runtime.camera = connection.camera;
  runtime.logger.info("openai.connect.start", { hasCamera: connection.camera !== null });

  try {
    await connectAttempt(runtime, connection.microphone, () => reconnectSession(runtime));
    runtime.logger.info("openai.connected");
  } catch (error) {
    if (runtime.isClosed) {
      return;
    }

    failSession(runtime, describeConnectionError(error instanceof Error ? error : null));
    throw error;
  }
}

function reconnectSession(runtime: SessionRuntime): void {
  const microphone = runtime.connection?.microphone;

  if (runtime.hasReconnected || microphone === undefined) {
    failSession(runtime, "OpenAI Live connection lost (connection_lost)");
    return;
  }

  runtime.hasReconnected = true;
  runtime.logger.info("openai.reconnect.start");
  discardAttempt(runtime);
  void connectAttempt(runtime, microphone, () => reconnectSession(runtime)).catch(
    (error: Error) => {
      failSession(runtime, describeConnectionError(error));
    },
  );
}

function describeConnectionError(error: Error | null): string {
  return error === null ? "OpenAI Live connection error" : error.message;
}
