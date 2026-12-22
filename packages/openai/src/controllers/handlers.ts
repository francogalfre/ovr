import { finishSession } from "@ovr/openai/controllers/lifecycle";
import type { ConnectionAttempt, SessionRuntime } from "@ovr/openai/controllers/schema";
import { sendSessionEvent } from "@ovr/openai/controllers/send";
import { respondToToolCall } from "@ovr/openai/controllers/tools";
import { buildAppendEvents } from "@ovr/openai/events/append";
import type { ServerEventHandlers, ServerFailure } from "@ovr/openai/events/schema";
import { collectResponseEvent } from "@ovr/openai/tools/collect";

export function createServerEventHandlers(
  runtime: SessionRuntime,
  attempt: ConnectionAttempt,
): ServerEventHandlers {
  return {
    started: () => startAttempt(runtime, attempt),
    transcript(fragment) {
      attempt.speech.hear(fragment.source);
      runtime.events.transcript(runtime.groupTranscript(fragment));
    },
    usage(activeSeconds) {
      runtime.events.usage({ inputTokens: 0, outputTokens: 0, totalTokens: 0, activeSeconds });
    },
    closed(reason) {
      runtime.logger.info("openai.session.closed", { reason });
      endSession(runtime, attempt, reason);
    },
    failure: (failure) => reportFailure(runtime, attempt, failure),
    response(delegationId, event) {
      if (runtime.isClosing) {
        return;
      }

      collectResponseEvent(
        {
          toolCalls: attempt.toolCalls,
          respond: (callId, output) => respondToToolCall(runtime, callId, output),
          emit: (toolCall) => runtime.events.toolCall(toolCall),
          logger: runtime.logger,
        },
        delegationId,
        event,
      );
    },
    delegation() {
      runtime.logger.info("openai.delegation.created");
    },
  };
}

function startAttempt(runtime: SessionRuntime, attempt: ConnectionAttempt): void {
  attempt.isStarted = true;
  attempt.hasAnnouncedCamera = runtime.camera !== null;

  const resumed = runtime.resumeContext === null ? [] : [runtime.resumeContext];

  for (const context of [...runtime.contexts, ...resumed]) {
    for (const event of buildAppendEvents("session.thinking.append", context)) {
      sendSessionEvent(runtime, event);
    }
  }

  attempt.gate.open();
}

function reportFailure(
  runtime: SessionRuntime,
  attempt: ConnectionAttempt,
  failure: ServerFailure,
): void {
  runtime.logger.warn("openai.event.error", { code: failure.code, message: failure.message });

  if (!attempt.isStarted) {
    attempt.gate.fail(new Error(`OpenAI Live could not start (${failure.code})`));
  }
}

function endSession(runtime: SessionRuntime, attempt: ConnectionAttempt, reason: string): void {
  if (!attempt.isStarted) {
    attempt.gate.fail(new Error(`OpenAI Live closed during startup (${reason})`));
    return;
  }

  finishSession(runtime);
}
