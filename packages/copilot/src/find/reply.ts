import type { LiveToolOutput } from "@ovr/contracts/live/contract";
import { MAXIMUM_SEARCH_CALL_COUNT } from "@ovr/copilot/find/limits";
import type { ScreenSide, SearchOutcome } from "@ovr/copilot/find/schema";

const FOUND_ADVICE = "A ring is on it. Say where it is in a few words.";

const UNSURE_ADVICE =
  "Nothing is marked. Say it only looks like it and ask if that is it. If they say yes, call overlay.";

const UNMARKED_ADVICE =
  "Nothing is marked. Say you saw it a moment ago, ask the user to hold still, then call find again.";

const CANNOT_MARK_ADVICE =
  "Stop calling find. Say you see it but cannot mark it, and ask the user to point at it.";

const KEEP_PANNING_ADVICE = "Ask the user to keep panning slowly, then call find again.";

const LIMIT_REASON = "too many looks in the last half minute";

const GIVE_UP_ADVICE = "Stop searching. Ask the user where it might be.";

export function describeSearch(outcome: SearchOutcome, missedCallCount: number): LiveToolOutput {
  switch (outcome.kind) {
    case "found":
      return {
        search: "found",
        found: outcome.markings.map(({ target }) => target.name),
        advice: FOUND_ADVICE,
      };
    case "unsure":
      return {
        search: "unsure",
        looksLike: outcome.target.name,
        advice: UNSURE_ADVICE,
      };
    case "gone":
      return {
        search: "seen",
        seen: outcome.target.name,
        where: describeSide(outcome.side),
        advice: `Nothing is marked. Ask the user to move the camera toward the ${outcome.side} of the screen, slowly, then call find again.`,
      };
    case "unmarked":
      return {
        search: "seen",
        seen: outcome.target.name,
        advice: missedCallCount < MAXIMUM_SEARCH_CALL_COUNT ? UNMARKED_ADVICE : CANNOT_MARK_ADVICE,
      };
    case "missed":
      return {
        search: "not found yet",
        ...(outcome.reason !== null && { reason: outcome.reason }),
        advice: missedCallCount < MAXIMUM_SEARCH_CALL_COUNT ? KEEP_PANNING_ADVICE : GIVE_UP_ADVICE,
      };
    case "limited":
      return { search: "stopped at the limit", reason: LIMIT_REASON, advice: GIVE_UP_ADVICE };
    case "failed":
      return { search: "failed", reason: outcome.reason, advice: outcome.advice };
    case "stopped":
      return { search: "stopped", reason: `Nothing was drawn: ${outcome.reason}.` };
  }
}

function describeSide(side: ScreenSide): string {
  return `past the ${side} of the screen or near it`;
}
