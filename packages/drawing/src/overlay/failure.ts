import { z } from "zod";

import type { LiveToolOutput } from "@ovr/contracts/live/contract";

const UNKNOWN_FAILURE_MESSAGE = "Could not draw the camera mark";

const FAILURE_ADVICE = "Nothing was drawn. Tell the user and offer to try again.";

export const OverlayFailureSchema = z.union([
  z.instanceof(z.ZodError),
  z.object({ message: z.string() }),
]);

export type OverlayFailure = z.infer<typeof OverlayFailureSchema>;

export function describeOverlayFailure(failure: OverlayFailure | null): LiveToolOutput {
  return { error: `${describeCause(failure)}. ${FAILURE_ADVICE}` };
}

function describeCause(failure: OverlayFailure | null): string {
  if (failure instanceof z.ZodError) {
    return `Overlay arguments are invalid: ${formatIssues(failure)}`;
  }

  if (failure === null || failure.message.length === 0) {
    return UNKNOWN_FAILURE_MESSAGE;
  }

  return failure.message.replace(/\.$/u, "");
}

function formatIssues(error: z.ZodError): string {
  return error.issues.map((issue) => `${issue.path.join(".")} ${issue.message}`).join("; ");
}
