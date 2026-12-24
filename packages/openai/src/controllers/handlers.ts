import { failSession, finishSession } from "@ovr/openai/controllers/lifecycle";
import type { ConnectionAttempt, SessionRuntime } from "@ovr/openai/controllers/schema";
import { sendSessionEvent } from "@ovr/openai/controllers/send";
import { respondToToolCall } from "@ovr/openai/controllers/tools";
import { buildAppendEvents } from "@ovr/openai/events/append";
import type { ResponseEvent, ServerEventHandlers, ServerFailure } from "@ovr/openai/events/schema";
import { describeRuntimeFailure } from "@ovr/openai/services/failure";
import { collectResponseEvent } from "@ovr/openai/tools/collect";

const EXPIRED_REASON = "expired";

const UNKNOWN_FAILURE_TEXT = "";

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
      if (runtime.isClosing || reportBackendFailure(runtime, event)) {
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
    return;
  }

  failOnRuntimeFailure(runtime, failure);
}

function reportBackendFailure(runtime: SessionRuntime, event: ResponseEvent): boolean {
  if (event.type === "error") {
    return failOnRuntimeFailure(runtime, {
      code: event.code ?? UNKNOWN_FAILURE_TEXT,
      message: event.message ?? UNKNOWN_FAILURE_TEXT,
    });
  }

  if (event.type !== "response.failed") {
    return false;
  }

  const { error } = event.response;

  return failOnRuntimeFailure(runtime, {
    code: error?.code ?? UNKNOWN_FAILURE_TEXT,
    message: error?.message ?? UNKNOWN_FAILURE_TEXT,
  });
}

function failOnRuntimeFailure(runtime: SessionRuntime, failure: ServerFailure): boolean {
  const description = describeRuntimeFailure(failure.code, failure.message);

  if (description === null) {
    return false;
  }

  failSession(runtime, description);

  return true;
}

function endSession(runtime: SessionRuntime, attempt: ConnectionAttempt, reason: string): void {
  if (!attempt.isStarted) {
    attempt.gate.fail(new Error(`OpenAI Live closed during startup (${reason})`));
    return;
  }

  if (reason === EXPIRED_REASON && !runtime.isClosing) {
    failSession(runtime, "OpenAI Live session reached its time limit (session_expired)");
    return;
  }

  finishSession(runtime);
}
