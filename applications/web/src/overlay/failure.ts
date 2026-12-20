import { z } from "zod";

import type { LiveToolOutput } from "@ovr/contracts/live/contract";

const UNKNOWN_FAILURE_MESSAGE = "Could not draw the camera mark";

export const OverlayFailureSchema = z.union([
  z.instanceof(z.ZodError),
  z.object({ message: z.string() }),
]);

export type OverlayFailure = z.infer<typeof OverlayFailureSchema>;

export function describeOverlayFailure(failure: OverlayFailure | null): LiveToolOutput {
  if (failure instanceof z.ZodError) {
    return { error: `Overlay arguments are invalid: ${formatIssues(failure)}` };
  }

  if (failure === null || failure.message.length === 0) {
    return { error: UNKNOWN_FAILURE_MESSAGE };
  }

  return { error: failure.message };
}

function formatIssues(error: z.ZodError): string {
  return error.issues.map((issue) => `${issue.path.join(".")} ${issue.message}`).join("; ");
}
